require('dotenv').config()
const express=require('express')
const bodyparser=require('body-parser')
const cors =require('cors')
const mongoose=require('mongoose')

const app=express();

app.use(cors());
app.use(bodyparser.json())
const customerroutes=require("./routes/customer");
const routesroute=require("./routes/route");
const bookingroute=require("./routes/booking")
app.use(bookingroute)
app.use(routesroute)
app.use(customerroutes)
app.use('/api/community', require('./routes/community'))   // Task 1: community
app.use('/api/notifications', require('./routes/notifications'))   // Task 2: notifications
app.use('/api/route-planner', require('./routes/routePlanner'))   // Task 4: route planner

const DBURL=process.env.MONGO_URI
mongoose.connect(DBURL)
.then(()=> console.log("Mongodb connected"))
.catch(err=> console.error('Mongodb connection error:' ,err))

app.get('/',(req,res)=>{
    res.send('Hello , Ted bus is working')
})

require('./services/jobs').start()   // Task 2: retries + journey reminders

const PORT= process.env.PORT || 5000
app.listen(PORT,()=>{
    console.log(`server is running on port ${PORT}`)
})
