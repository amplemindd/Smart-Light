// PASSWORD comes from the GoDaddy secrets
const { PORT = 3000, PASSWORD = "" } = process.env;
if (PASSWORD.length < 12) {
  console.error("Set the PASSWORD secret (at least 12 characters)");
  process.exit(1);
}
module.exports = { PORT, PASSWORD };
