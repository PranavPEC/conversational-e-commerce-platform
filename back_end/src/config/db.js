import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

// Connects to MongoDB. It resolves ONLY when the connection works and THROWS when it cannot,
// so index.js can refuse to start a server that has no database (it used to print the error
// and carry on, serving 500s with /health still saying OK).
const mongoConnect = async () => {
    // Once connected, the driver reconnects by itself after a blip; these lines just make it visible.
    mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected. The driver keeps trying to reconnect."));
    mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected."));
    mongoose.connection.on("error", (error) => console.error("MongoDB error:", error.message));

    // Give up after 10 seconds instead of the driver's default of 30.
    await mongoose.connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 10000 });
    console.log("DB Connected ✅.");
};
export default mongoConnect;
