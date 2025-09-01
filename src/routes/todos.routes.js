import { Router } from "express";
import todosController from "../controllers/todos.controller.js";

const router = Router();

router.get("/", todosController.list);
router.get("/:id", todosController.get);
router.post("/", todosController.create);
router.patch("/:id", todosController.patch);
router.put("/:id", todosController.put);
router.delete("/:id", todosController.delete);

export default router;
