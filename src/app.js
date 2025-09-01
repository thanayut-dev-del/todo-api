import express from "express";
import morgan from "morgan";
import todosRouter from "./routes/todos.routes.js";

const app = express();

app.use(express.json());
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));

app.get("/status", (_req, res) => {
  res.json({ ok: true, service: "todo-api" });
});

// mount routes
app.use("/todos", todosRouter);

// 404 fallback
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

export default app;