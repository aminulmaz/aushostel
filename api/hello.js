// A simple function to test if API routing works
export default function handler(req, res) {
  console.log("[API /hello] Request received!"); // Log to terminal
  res.status(200).json({ message: "Hello from the API!" });
}