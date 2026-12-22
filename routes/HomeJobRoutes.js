import { Router } from "express";
import {
  CreateCareerOpportunity,
  CreatePopularRole,
  DeleteCareerOpportunity,
  DeletePopularRole,
  GetCareerOpportunities,
  GetPopularRoles,
  UpdateCareerOpportunity,
  UpdatePopularRole,
} from "../controllers/HomeJobController.js";
import userAuth from "../middleware/authMiddleware.js";
import Adminmid from "../middleware/adminMiddleware.js";

const HomeJobRouter = Router();

HomeJobRouter.post(
  "/career-opportunities/create",
  userAuth,
  Adminmid,
  CreateCareerOpportunity,
);
HomeJobRouter.get("/career-opportunities/get", GetCareerOpportunities);
HomeJobRouter.put(
  "/career-opportunities/update/:id",
  userAuth,
  Adminmid,
  UpdateCareerOpportunity,
);
HomeJobRouter.delete(
  "/career-opportunities/delete/:id",
  userAuth,
  Adminmid,
  DeleteCareerOpportunity,
);

HomeJobRouter.post(
  "/popular-roles/create",
  userAuth,
  Adminmid,
  CreatePopularRole,
);
HomeJobRouter.get("/popular-roles/get", GetPopularRoles);
HomeJobRouter.put(
  "/popular-roles/update/:id",
  userAuth,
  Adminmid,
  UpdatePopularRole,
);
HomeJobRouter.delete(
  "/popular-roles/delete/:id",
  userAuth,
  Adminmid,
  DeletePopularRole,
);

export default HomeJobRouter;
