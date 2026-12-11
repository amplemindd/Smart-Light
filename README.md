# Smart Light (Node.js + React)

## Zaroori: wiring check karein
Diagram me Live aur Neutral ulte hain. Sahi wiring:
- Plug LIVE -> MCB input. MCB output -> contactor 1L1 aur relay NO
- Relay COM -> contactor A1. Contactor 2T1 -> bulb
- Plug NEUTRAL -> contactor A2 aur bulb (dusra terminal)
Mains band karke, plug nikal kar, electrician se check karwayein.

## GitHub par push
    git init
    git add .
    git commit -m "smart light"
    git branch -M main
    git remote add origin https://github.com/USERNAME/smart-light.git
    git push -u origin main

## GoDaddy Node.js Hosting
1. https://setup.godaddy.com/nodejs par GitHub repo se app banayein (branch main)
2. Environment variables: PASSWORD aur DEVICE_KEY (12+ characters)
3. Preview me deploy karke test karein, phir publish karein aur domain jodein

## ESP32
`smart_light.ino` me WiFi, domain, DEVICE_KEY aur RELAY_PIN bharein.
WiFi password wali file GitHub par push na karein.

## Dhyan rahe
- Schedule India time (Asia/Kolkata) par chalte hain.
- Schedule data.json me save hote hain; redeploy ya restart par mit sakte hain.
- Server na mile to light aakhri state me rehti hai.
