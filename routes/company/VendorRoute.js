import express from "express";
import {
  addVendor,
  deleteVendor,
  getVendor,
  listVendors,
  updateVendor,
  vendorSubmitRequest,
  vendorSubmitRequestlist,
  updateVendorSubmitRequest,
  deleteVendorSubmitRequest,
  getSharedCandidate,
  vendorSubmitRequestOne,
  companyShortListCandidate,
  redeemCompanyShortlistProfileLink,
  getSharedSortListCandidate,
} from "../../controllers/company/VendorController.js";
import userAuth from "../../middleware/authMiddleware.js";
import Companymid from "../../middleware/companyMiddleware.js";

const vendorRouter = express.Router();

vendorRouter.post(
  "/profile-link/redeem",
  express.json(),
  redeemCompanyShortlistProfileLink,
);

vendorRouter.use(userAuth, Companymid);

vendorRouter.post("/", addVendor);
vendorRouter.post("/submit-request", vendorSubmitRequest);
vendorRouter.post("/shortlist-candidates", companyShortListCandidate);
vendorRouter.delete(
  "/delete-vendor-submit-request/:id",
  deleteVendorSubmitRequest,
);
vendorRouter.put(
  "/update-vendor-submit-request/:id",
  updateVendorSubmitRequest,
);
vendorRouter.get("/submit-request/list", vendorSubmitRequestlist);
vendorRouter.get("/get-shared-candidate", getSharedCandidate);
vendorRouter.get("/get-shared-sortlist-candidate", getSharedSortListCandidate);
vendorRouter.get("/get-vendor-submit-request-one", vendorSubmitRequestOne);
vendorRouter.get("/", listVendors);
vendorRouter.get("/:id", getVendor);
vendorRouter.put("/:id", updateVendor);
vendorRouter.delete("/:id", deleteVendor);

export default vendorRouter;
