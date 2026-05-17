import express from "express"
import dotenv from "dotenv"
import songRoutes from "./route.js"
import redis from "redis"
import cors from "cors"

dotenv.config()

export const redisClient = redis.createClient({
    password: process.env.Redis_Password!,
    socket: {
        host: "oak-grass-plentiful-68841.db.redis.io",
        port: 13242,
        reconnectStrategy: (retries) => {
            if (retries > 10) {
                console.error("Redis: max retries reached")
                return new Error("Max retries exceeded")
            }
            return Math.min(retries * 200, 3000)
        },
    }

})

redisClient.on("error", (err) => console.error("Redis error:", err.message))
redisClient.on("reconnecting", () => console.log("Redis reconnecting..."))
redisClient.on("ready", () => console.log("Redis ready"))


redisClient
    .connect()
    .then(() => console.log("Connected to Redis"))
    .catch((err) => console.log("Error connecting to Redis", err))

const app = express()

app.use(cors())

app.use("/api/v1", songRoutes)


const port = process.env.PORT

app.listen(port, () => {
    console.log(`Server is running on port ${port}`)
})