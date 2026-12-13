"""Deterministic standard-library simulation of the 11-16 state-machine lesson.

This is a semantic simulation, not the LangGraph runtime. It imports only the
Python standard library and never imports langgraph, langchain_core, or
langchain_anthropic. The scripted "model" is a string template, so every printed
value is reproducible.

What it reproduces from the lesson:

- a typed State dict whose `messages` field carries an append-only reducer;
- `agent` and `tools` nodes, a conditional edge from `agent`, and a static edge
  from `tools` back to `agent`;
- an append-only checkpoint log keyed by (thread_id, checkpoint_id);
- `interrupt_before=["tools"]` so execution pauses before a side effect;
- approval and resume after the pause;
- rejection with a reviewer message, where the tools node runs nothing;
- a time-travel fork from an earlier checkpoint with a different question.

Run from the repository root:

    python3 video-productions/handoff/11-16/state_machine_demo.py
"""

from __future__ import annotations

import ast
import json
from dataclasses import dataclass, field
from typing import Annotated, Callable, TypedDict, get_type_hints


END = "__end__"


# Messages and reducer -------------------------------------------------------


def add_messages(left: list[dict], right: list[dict]) -> list[dict]:
    """Append-only reducer: new messages extend the list instead of replacing it.

    This mirrors `langgraph.graph.message.add_messages` for the narrow case the
    lesson uses. Real LangGraph also de-duplicates by message id; the demo never
    reuses an id.
    """
    return [*left, *right]


class State(TypedDict):
    messages: Annotated[list[dict], add_messages]


REDUCERS = {
    name: hint.__metadata__[0]
    for name, hint in get_type_hints(State, include_extras=True).items()
    if getattr(hint, "__metadata__", None)
}


def merge(state: dict, update: dict) -> dict:
    merged = dict(state)
    for key, value in update.items():
        reducer: Callable | None = REDUCERS.get(key)
        merged[key] = reducer(merged[key], value) if reducer else value
    return merged


def human(text: str, message_id: str) -> dict:
    return {"id": message_id, "role": "human", "content": text}


def ai(text: str, message_id: str, tool_calls: list[dict] | None = None) -> dict:
    message = {"id": message_id, "role": "ai", "content": text}
    if tool_calls:
        message["tool_calls"] = tool_calls
    return message


def tool(content: str, message_id: str, call: dict) -> dict:
    return {
        "id": message_id,
        "role": "tool",
        "content": content,
        "tool_call_id": call["id"],
        "name": call["name"],
    }


def describe_call(call: dict) -> str:
    args = json.dumps(call["args"], ensure_ascii=False, sort_keys=True)
    return f"{call['name']}({args})"


# Scripted model and tools ---------------------------------------------------


def scripted_agent(state: dict) -> dict:
    """Return a partial state the way a tools-bound model node would."""
    messages = state["messages"]
    last = messages[-1]

    if last["role"] == "tool":
        if last["name"] == "calculator":
            answer = f"17 * 23 = {last['content']}"
        else:
            answer = last["content"]
        print(f"    ai: {answer}")
        return {"messages": [ai(answer, f"ai-{len(messages) + 1}")]}

    if last["role"] == "ai" and last["content"].startswith("Blocked by human reviewer."):
        answer = "Understood. The refund was not issued."
        print(f"    ai: {answer}")
        return {"messages": [ai(answer, f"ai-{len(messages) + 1}")]}

    question = next(item["content"] for item in reversed(messages) if item["role"] == "human")
    call_id = f"call-{len(messages) + 1}"
    if "Anthropic" in question:
        call = {"id": call_id, "name": "web_lookup", "args": {"query": "anthropic headquarters"}}
    elif "17 * 23" in question:
        call = {"id": call_id, "name": "calculator", "args": {"expression": "17 * 23"}}
    elif "refund" in question.lower():
        call = {"id": call_id, "name": "issue_refund", "args": {"order_id": "7781"}}
    else:
        print("    ai: I can help with that.")
        return {"messages": [ai("I can help with that.", f"ai-{len(messages) + 1}")]}
    print(f"    ai tool_call: {describe_call(call)}")
    return {"messages": [ai("", f"ai-{len(messages) + 1}", [call])]}


class ToolLedger:
    """Counts real tool executions so the rejection path can prove zero."""

    def __init__(self) -> None:
        self.executed = 0
        self.skipped = 0

    def run(self, state: dict) -> dict:
        last = state["messages"][-1]
        calls = last.get("tool_calls") or []
        if not calls:
            self.skipped += 1
            print("    skipped: no tool_calls on the last message")
            return {}
        results = []
        for call in calls:
            self.executed += 1
            content = run_tool(call)
            print(f"    tool: {content}")
            results.append(tool(content, f"tool-{self.executed}", call))
        return {"messages": results}


def evaluate(node: ast.AST):
    """Evaluate only integer/float arithmetic; no names, calls, or attributes."""
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.USub, ast.UAdd)):
        value = evaluate(node.operand)
        return -value if isinstance(node.op, ast.USub) else value
    if isinstance(node, ast.BinOp) and isinstance(node.op, (ast.Add, ast.Sub, ast.Mult, ast.Div)):
        left, right = evaluate(node.left), evaluate(node.right)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        return left / right
    raise ValueError("unsupported expression")


def run_tool(call: dict) -> str:
    if call["name"] == "web_lookup":
        facts = {
            "anthropic headquarters": "Anthropic is headquartered in San Francisco, California.",
            "python release year": "Python was first released in 1991.",
        }
        return facts.get(call["args"]["query"].strip().lower(), "unknown")
    if call["name"] == "calculator":
        tree = ast.parse(call["args"]["expression"], mode="eval")
        return str(evaluate(tree.body))
    if call["name"] == "issue_refund":
        return f"refund issued for order {call['args']['order_id']}"
    return "ERROR: unknown tool"


# Graph ----------------------------------------------------------------------


class StateGraph:
    """Minimal builder: nodes, static edges, conditional edges, entry point."""

    def __init__(self, schema: type[TypedDict]) -> None:
        self.schema = schema
        self.nodes: dict[str, Callable] = {}
        self.edges: dict[str, str] = {}
        self.routers: dict[str, tuple[Callable, dict]] = {}
        self.entry: str | None = None

    def add_node(self, name: str, action: Callable) -> None:
        self.nodes[name] = action

    def set_entry_point(self, name: str) -> None:
        self.entry = name

    def add_edge(self, source: str, target: str) -> None:
        self.edges[source] = target

    def add_conditional_edges(self, source: str, router: Callable, mapping: dict) -> None:
        self.routers[source] = (router, mapping)

    def compile(self, checkpointer: "Checkpointer", interrupt_before: tuple[str, ...] = ()) -> "CompiledGraph":
        return CompiledGraph(self, checkpointer, interrupt_before)


@dataclass
class Checkpoint:
    id: str
    thread: str
    step: str
    next: tuple[str, ...]
    messages: list[dict]
    interrupt: bool = False
    note: str = ""


@dataclass
class Checkpointer:
    """Append-only log keyed by (thread, checkpoint id)."""

    entries: list[Checkpoint] = field(default_factory=list)

    def append(
        self,
        thread: str,
        step: str,
        next_nodes: tuple[str, ...],
        state: dict,
        interrupt: bool = False,
        note: str = "",
    ) -> Checkpoint:
        entry = Checkpoint(
            id=f"cp-{len(self.entries) + 1:02d}",
            thread=thread,
            step=step,
            next=next_nodes,
            messages=[dict(message) for message in state["messages"]],
            interrupt=interrupt,
            note=note,
        )
        self.entries.append(entry)
        return entry


class Paused:
    def __init__(self, checkpoint: Checkpoint, nodes: list[str]) -> None:
        self.checkpoint = checkpoint
        self.nodes = nodes

    def describe(self) -> str:
        return f"paused at {self.checkpoint.id}, next={self.checkpoint.next[0]}"


@dataclass
class Done:
    checkpoint: Checkpoint
    nodes: list[str]


class CompiledGraph:
    def __init__(self, graph: StateGraph, checkpointer: Checkpointer, interrupt_before: tuple[str, ...]) -> None:
        self.graph = graph
        self.checkpointer = checkpointer
        self.interrupt_before = set(interrupt_before)

    def _next(self, node: str, state: dict) -> str:
        if node in self.graph.routers:
            router, mapping = self.graph.routers[node]
            return mapping[router(state)]
        return self.graph.edges.get(node, END)

    def start(self, thread: str, message: dict, note: str = "") -> "Paused | Done":
        state = merge({"messages": []}, {"messages": [message]})
        entry = self.graph.entry
        self.checkpointer.append(thread, "input", (entry,), state, note=note)
        return self._run(thread, state, entry, nodes=[])

    def resume(self, paused: Paused, approve: bool, reviewer: dict | None = None) -> "Paused | Done":
        state = {"messages": list(paused.checkpoint.messages)}
        note = ""
        if not approve:
            state = merge(state, {"messages": [reviewer]})
            note = "REJECTED"
            print("  reject -> reviewer message appended")
            print(f"    reviewer: {reviewer['content']}")
        else:
            print(f"  approve -> resume from {paused.checkpoint.id}")
        target = paused.checkpoint.next[0]
        return self._run(paused.checkpoint.thread, state, target, nodes=list(paused.nodes), skip_interrupt=target, first_note=note)

    def _run(
        self,
        thread: str,
        state: dict,
        current: str,
        nodes: list[str],
        skip_interrupt: str | None = None,
        first_note: str = "",
    ) -> "Paused | Done":
        while current != END:
            if current in self.interrupt_before and current != skip_interrupt:
                paused = self.checkpointer.entries[-1]
                paused.interrupt = True
                print(f"  INTERRUPT before {current}")
                print(f"    pending: {describe_call(state['messages'][-1]['tool_calls'][0])}")
                print(f"    checkpoint: {paused.id}  next={current}")
                return Paused(paused, list(nodes))
            print(f"  <<{current}>>")
            update = self.graph.nodes[current](state)
            state = merge(state, update)
            nodes.append(current)
            if current in self.interrupt_before:
                skip_interrupt = None
            next_node = self._next(current, state)
            self.checkpointer.append(thread, current, (next_node,), state, note=first_note)
            first_note = ""
            current = next_node
        final = self.checkpointer.entries[-1]
        return Done(final, nodes)


# Driver ---------------------------------------------------------------------


def should_continue(state: dict) -> str:
    last = state["messages"][-1]
    return "tools" if last.get("tool_calls") else END


def build_graph(ledger: ToolLedger) -> StateGraph:
    graph = StateGraph(State)
    graph.add_node("agent", scripted_agent)
    graph.add_node("tools", ledger.run)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")
    return graph


def cps(checkpointer: Checkpointer, start: int, end: int) -> str:
    return f"{checkpointer.entries[start].id} .. {checkpointer.entries[end].id}"


def main() -> None:
    print("11-16 LangGraph state machines -- local stdlib simulation")
    print("Runtime: Python stdlib only; no langgraph, langchain_core, or langchain_anthropic import")
    print("This is a semantic simulation, not the LangGraph runtime.")
    print("State: State(TypedDict) with messages: Annotated[list[dict], add_messages]")
    print()

    checkpointer = Checkpointer()
    ledger = ToolLedger()
    app = build_graph(ledger).compile(checkpointer, interrupt_before=("tools",))

    print("RUN A -- approval path (thread demo-42)")
    print('  input      human: "Where is Anthropic headquartered?"')
    first = app.start("demo-42", human("Where is Anthropic headquartered?", "human-1"))
    assert isinstance(first, Paused)
    approval_resume_from = first.checkpoint.id
    resumed = app.resume(first, approve=True)
    assert isinstance(resumed, Done)
    approval_nodes = " -> ".join(resumed.nodes)
    approval_entries = [entry for entry in checkpointer.entries if entry.thread == "demo-42" and entry.id <= resumed.checkpoint.id]
    approval_count = len(approval_entries)
    approval_resume_to = checkpointer.entries[approval_entries.index(first.checkpoint) + 1].id
    print(f"  node sequence: {approval_nodes}")
    print(f"  checkpoints: {approval_count} ({cps(checkpointer, 0, approval_count - 1)})")
    print(f"  final checkpoint: {resumed.checkpoint.id}  next=END")
    print()

    start_b = len(checkpointer.entries)
    tools_before_b = ledger.executed
    print("RUN B -- rejection path (thread demo-reject)")
    print('  input      human: "Refund order 7781."')
    rejected = app.start("demo-reject", human("Refund order 7781.", "human-2"))
    assert isinstance(rejected, Paused)
    reviewer = ai("Blocked by human reviewer.", "reviewer-1")
    rejected_done = app.resume(rejected, approve=False, reviewer=reviewer)
    assert isinstance(rejected_done, Done)
    rejection_nodes = " -> ".join(
        "tools(skipped)" if node == "tools" else node for node in rejected_done.nodes
    )
    rejection_count = len(checkpointer.entries) - start_b
    print(f"  node sequence: {rejection_nodes}")
    print(f"  tools executed: {ledger.executed - tools_before_b}")
    print("  reviewer messages: 1")
    print(f"  checkpoints: {rejection_count} ({cps(checkpointer, start_b, len(checkpointer.entries) - 1)})")
    print()

    start_c = len(checkpointer.entries)
    print("RUN C -- time travel fork (thread demo-42, from cp-01)")
    fork_state = merge({"messages": list(checkpointer.entries[0].messages)}, {"messages": [human("What is 17 * 23?", "human-3")]})
    print('  replay input: "What is 17 * 23?"')
    checkpointer.append("demo-42", "input", ("agent",), fork_state, note="FORK")
    fork_paused = app._run("demo-42", fork_state, "agent", nodes=[])
    assert isinstance(fork_paused, Paused)
    fork_done = app.resume(fork_paused, approve=True)
    assert isinstance(fork_done, Done)
    fork_nodes = " -> ".join(fork_done.nodes)
    fork_count = len(checkpointer.entries) - start_c
    print(f"  replayed nodes: {len(fork_done.nodes)} ({fork_nodes})")
    print(f"  replay checkpoints: {fork_count} ({cps(checkpointer, start_c, len(checkpointer.entries) - 1)})")
    print()

    print(f"CHECKPOINT LOG (append-only, {len(checkpointer.entries)} entries)")
    for entry in checkpointer.entries:
        flags = []
        if entry.interrupt:
            flags.append("INTERRUPT")
        if entry.note:
            flags.append(entry.note)
        if entry.note == "FORK":
            flags.append("<-cp-01")
        suffix = f"  {' '.join(flags)}" if flags else ""
        target = "END" if entry.next[0] == END else entry.next[0]
        print(f"  {entry.id}  {entry.thread:<12} {entry.step:<6} next={target}{suffix}")
    print()

    print("SUMMARY")
    print(f"  approval node sequence: {approval_nodes}")
    print(f"  approval checkpoints: {approval_count}")
    print("  interrupt pause: before tools")
    print(f"  approval resume: {approval_resume_from} -> {approval_resume_to}")
    print(f"  rejection node sequence: {rejection_nodes}")
    print("  rejection: 1 reviewer message, 0 tools executed")
    print(f"  fork replay: {len(fork_done.nodes)} nodes from {checkpointer.entries[0].id}")
    print(f"  total checkpoints: {len(checkpointer.entries)}")


if __name__ == "__main__":
    main()
