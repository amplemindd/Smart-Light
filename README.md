# Smart Light (Node.js + React)

## Important: check the wiring
The Live and Neutral wires in the diagram are swapped. Correct wiring:
- Plug LIVE -> MCB input. MCB output -> contactor 1L1 and relay NO
- Relay COM -> contactor A1. Contactor 2T1 -> bulb
- Plug NEUTRAL -> contactor A2 and bulb (other terminal)
Switch off the mains, unplug, and have an electrician check it.

## Push to GitHub
    git init
    git add .
    git commit -m "smart light"
    git branch -M main
    git remote add origin https://github.com/USERNAME/smart-light.git
    git push -u origin main

## GoDaddy Node.js Hosting
1. Create the app from your GitHub repo at https://setup.godaddy.com/nodejs (branch main)
2. Environment variable: PASSWORD (12+ characters)
3. Deploy to Preview and test, then publish and connect your domain

## ESP32
WiFi, server address and relay pin are set from the website (Update code tab).
Do not push any file containing your WiFi password to GitHub.

## Notes
- Schedules run on India time (Asia/Kolkata).
- Schedules are saved in data.json; they may be lost on redeploy or restart.
- If the server is unreachable, the light stays in its last state.
