import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import parks from "./parks";
import sites from "./sites";
import residents from "./residents";
import vehicles from "./vehicles";
import messages from "./messages";
import announcements from "./announcements";
import bulletins from "./bulletins";
import workOrders from "./workOrders";
import violations from "./violations";
import utilityPins from "./utilityPins";
import payments from "./payments";
import stripeRoutes from "./stripe";
import staffMessages from "./staffMessages";
import ai from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(parks);
router.use(sites);
router.use(residents);
router.use(vehicles);
router.use(messages);
router.use(announcements);
router.use(bulletins);
router.use(workOrders);
router.use(violations);
router.use(utilityPins);
router.use(payments);
router.use(stripeRoutes);
router.use(staffMessages);
router.use(ai);

export default router;
