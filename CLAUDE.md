## Graphify

- For questions about code structure, callers, dependencies or the impact of a change, use Graphify's tools before grep: `query_graph` (search), `get_node` / `get_neighbors` (a symbol and its callers/callees), `affected` / `get_pr_impact` (impact of a change), `shortest_path`, `import_cycles`, `god_nodes`, `graph_stats`.
- Graphify runs locally (`graphify-mcp` on `graphify-out/graph.json`, see `.mcp.json`). The graph does not refresh itself: run `graphify update .` after code changes.
- Use grep for exact strings (literal text, error messages, config keys).
- If a Graphify tool fails, say so and fall back to grep.
- When the code and the docs disagree, follow the code.
