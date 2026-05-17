import { sql } from "./config/db.js";
import TryCatch from "./TryCatch.js";
import { redisClient } from "./index.js"

export const getAllAlbum = TryCatch(async (req, res) => {
    let albums
    const CACHE_EXPIRY = 420

    if (redisClient.isReady) {
        albums = await redisClient.get("albums")
    }

    if (albums) {
        console.log("Albums fetched from cache")
        return res.json(JSON.parse(albums))
    } else {
        console.log("Cache misses")
        albums = await sql`SELECT * FROM albums`
        if (redisClient.isReady) {
            await redisClient.set("albums", JSON.stringify(albums), {
                EX: CACHE_EXPIRY,
            })
        }
        res.json(albums)
        return
    }

})

export const getAllSongs = TryCatch(async (req, res) => {
    let songs

    const CACHE_EXPIRY = 420

    if (redisClient.isReady) {
        songs = await redisClient.get("songs")
    }
    
    if (songs) {
        console.log("Songs fetched from cache")
        return res.json(JSON.parse(songs))
    } else {
        console.log("Cache misses")
        songs = await sql`SELECT * FROM songs`
        if (redisClient.isReady) {
            await redisClient.set("songs", JSON.stringify(songs), {
                EX: CACHE_EXPIRY,
            })
        }
        res.json(songs)
        return
    }
})

export const getAllSongsOfAlbum = TryCatch(async (req, res) => {
    const { id } = req.params

    const CACHE_EXPIRY = 420
    if(redisClient.isReady){
        const cachedData = await redisClient.get(`album_songs_${id}`)
        if(cachedData){
            console.log("cache hit")
            return res.json(JSON.parse(cachedData))
        }
    }

    let album, songs
    album = await sql`SELECT * FROM albums WHERE id = ${id}`

    if (album.length === 0) {
        return res.status(404).json({
            message: "No album found with the given id",
        })
    }

    songs = await sql`SELECT * FROM songs WHERE album_id = ${id}`

    const response = { songs, album: album[0] }

    if(redisClient.isReady){
        await redisClient.set(`album_songs_${id}`, JSON.stringify(response), {
            EX: CACHE_EXPIRY,
        })
    }

    console.log("cache miss")

    res.json(response)

})

export const getSingleSong = TryCatch(async (req, res) => {
    
    const CACHE_EXPIRY = 600

    try {
        if(redisClient.isReady){
            const cachedData = await redisClient.get(`song_${req.params.id}`)
            if(cachedData){
                console.log("cache hit")
                return res.json(JSON.parse(cachedData))
            }
        }
    } catch (error) {
        console.error("Error reading cached song:", error)
    }

    const song = await sql`SELECT * FROM songs WHERE id = ${req.params.id}`

    try {
        if(redisClient.isReady){
            await redisClient.set(`song_${req.params.id}`, JSON.stringify(song[0]), {
                EX: CACHE_EXPIRY,
            })
        }
    } catch (error) {
        console.error("Error writing song:", error)
    }

    console.log("cache miss")

    res.json(song[0])
})