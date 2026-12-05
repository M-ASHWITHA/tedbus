const express=require("express")
const router=express.Router();
const bookingController=require("../controller/booking")
const { auth } = require("../middleware/community")

router.post("/booking",bookingController.addbooking);
router.get("/booking/:id",bookingController.getBooking);
router.patch("/booking/:id/cancel", auth, bookingController.cancelBooking);   // Task 2
module.exports=router;
