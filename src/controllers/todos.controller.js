import crypto from "crypto";
import { nowISO } from "../utils/time.js";

/**
 * class TodoRepository 
 */
class TodoRepository {
  async list(_filter = {}) { throw new Error("Not implemented"); }
  async get(_id) { throw new Error("Not implemented"); }
  async create(_title) { throw new Error("Not implemented"); }
  async updatePartial(_id, _fields) { throw new Error("Not implemented"); }
  async replace(_id, _payload) { throw new Error("Not implemented"); }
  async delete(_id) { throw new Error("Not implemented"); }
}

/**
 * In-memory
 */
class InMemoryTodoRepository extends TodoRepository {
  constructor() {
    super();
    /** @type {{id:string,title:string,completed:boolean,createdAt:string,updatedAt:string}[]} */
    this.todos = [];
  }

  async list(filter = {}) {
    const { q, completed } = filter;
    let result = [...this.todos];

    if (q) {
      const kw = String(q).toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(kw));
    }
    if (completed !== undefined) {
      result = result.filter((t) => t.completed === completed);
    }
    return { count: result.length, items: result };
  }

  async get(id) {
    return this.todos.find((t) => t.id === id) || null;
  }

  async create(title) {
    const todo = {
      id: crypto.randomUUID(),
      title: title.trim(),
      completed: false,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    this.todos.unshift(todo);
    return todo;
  }

  async updatePartial(id, fields) {
    const todo = await this.get(id);
    if (!todo) return null;

    if (fields.title !== undefined) todo.title = fields.title.trim();
    if (fields.completed !== undefined) todo.completed = fields.completed;
    todo.updatedAt = nowISO();
    return todo;
  }

  async replace(id, payload) {
    const todo = await this.get(id);
    if (!todo) return null;

    todo.title = payload.title.trim();
    todo.completed = payload.completed;
    todo.updatedAt = nowISO();
    return todo;
  }

  async delete(id) {
    const idx = this.todos.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const [deleted] = this.todos.splice(idx, 1);
    return deleted;
  }
}

/** Validation helpers */
const validateBody = (body, isCreate = true) => {
  const errors = [];
  if (isCreate) {
    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      errors.push("Field 'title' is required and must be non-empty string.");
    }
  } else {
    if (
      body.title !== undefined &&
      (typeof body.title !== "string" || body.title.trim().length === 0)
    ) {
      errors.push("If provided, 'title' must be non-empty string.");
    }
  }
  if (body.completed !== undefined && typeof body.completed !== "boolean") {
    errors.push("If provided, 'completed' must be boolean.");
  }
  return errors;
};

/**
 * class TodosController
 */
export class TodosController {
  /** @param {TodoRepository} repo */
  constructor(repo) {
    this.repo = repo;
    
    this.list = this.list.bind(this);
    this.get = this.get.bind(this);
    this.create = this.create.bind(this);
    this.patch = this.patch.bind(this);
    this.put = this.put.bind(this);
    this.delete = this.delete.bind(this);
  }

  async list(req, res) {
    const { q, completed } = req.query;
    if (completed !== undefined && completed !== "true" && completed !== "false") {
      return res.status(400).json({ error: "completed must be 'true' or 'false'" });
    }
    const filter = {
      q,
      completed: completed === undefined ? undefined : completed === "true",
    };
    const result = await this.repo.list(filter);
    res.json(result);
  }

  async get(req, res) {
    const todo = await this.repo.get(req.params.id);
    if (!todo) return res.status(404).json({ error: "Not found" });
    res.json(todo);
  }

  async create(req, res) {
    const errors = validateBody(req.body, true);
    if (errors.length) return res.status(400).json({ errors });
    const todo = await this.repo.create(req.body.title);
    res.status(201).json(todo);
  }

  async patch(req, res) {
    const errors = validateBody(req.body, false);
    if (errors.length) return res.status(400).json({ errors });
    const updated = await this.repo.updatePartial(req.params.id, {
      title: req.body.title,
      completed: req.body.completed,
    });
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  }

  async put(req, res) {
    const { title, completed } = req.body || {};
    if (typeof title !== "string" || title.trim().length === 0 || typeof completed !== "boolean") {
      return res.status(400).json({
        errors: ["PUT requires 'title' (non-empty string) and 'completed' (boolean)."],
      });
    }
    const replaced = await this.repo.replace(req.params.id, { title, completed });
    if (!replaced) return res.status(404).json({ error: "Not found" });
    res.json(replaced);
  }

  async delete(req, res) {
    const deleted = await this.repo.delete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ deleted });
  }
}

/**
 * Export instance 
 */
const repo = new InMemoryTodoRepository();
const todosController = new TodosController(repo);
export default todosController;
