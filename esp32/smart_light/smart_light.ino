#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

const char* ssid = "YOUR_WIFI_NAME";
const char* pass = "YOUR_WIFI_PASSWORD";

// Apna GoDaddy domain daalein (https ke saath)
const char* serverUrl = "https://YOUR-DOMAIN.com/api/device";
const char* deviceKey = "YOUR_DEVICE_KEY";  // GoDaddy wali DEVICE_KEY

// Aapke code me 5 tha, diagram me 23. Jis pin par IN wire laga hai wahi likhein
#define RELAY_PIN 5

WiFiClientSecure client;
HTTPClient http;

void setup() {
  client.setInsecure();  // encrypted, par server certificate verify nahi hota
  http.setReuse(true);
  Serial.begin(115200);
  digitalWrite(RELAY_PIN, HIGH);  // OFF (active LOW relay)
  pinMode(RELAY_PIN, OUTPUT);
  WiFi.begin(ssid, pass);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi connect ho raha hai...");
    delay(1000);
    return;
  }
  http.setTimeout(5000);
  http.begin(client, serverUrl);
  http.addHeader("x-device-key", deviceKey);
  int code = http.GET();
  if (code == 200) {
    String state = http.getString();
    if (state == "1") digitalWrite(RELAY_PIN, LOW);
    else if (state == "0") digitalWrite(RELAY_PIN, HIGH);
  } else {
    Serial.printf("Server error: %d\n", code);
  }
  http.end();
  delay(2000);
}
