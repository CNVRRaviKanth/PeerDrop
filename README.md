# PeerDrop

**Share files directly, fast, and privately — straight from browser to browser.**

PeerDrop lets you send files of any type directly to another device without uploading them to a cloud server. No file size limits from third-party storage, no waiting for uploads before downloads begin — just create a room, share a short code, and drop your file.

---

## Why PeerDrop?

- **Direct Peer-to-Peer:** Files travel straight between the sender and receiver.
- **Private by Design:** Your files are never stored on a server.
- **Verified Transfers:** Every file is checked automatically to ensure it arrives intact.
- **Simple Room Codes:** Connect two devices in seconds using a 5-character code.
- **Transfer History:** Keep track of the files you've sent and received in your dashboard.

---

## Features

- **Instant Room Creation & Joining:** Generate a 5-character room code to share files, or enter a code to receive them.
- **Real-Time Transfer Metrics:** View live progress percentage and transfer speed while sending or receiving.
- **Automatic File Verification:** Ensures received files match the original without corruption.
- **User Accounts & Profile:** Sign up, log in, view your transfer statistics (total files sent, received, and data volume), update your password, or delete your account.
- **Transfer History Log:** Browse past sent and received files right from your dashboard.
- **Light & Dark Mode:** Switch between light and dark themes at any time.

---

## How to Use

1. **Sign Up or Log In**
   - Create an account or log in to access your dashboard.

2. **Start a Transfer (Sender)**
   - Click **Create Room** on your dashboard to generate a 5-character room code.
   - Share that code with the person receiving the file.
   - Once they join and the connection is ready, select the file you want to send.

3. **Receive a File (Receiver)**
   - Enter the 5-character room code from the sender and click **Join Room**.
   - Wait for the transfer to complete, then download your file.

---

## Getting Started (Local Setup)

1. **Start the Backend**
   ```bash
   cd server
   npm install
   npm run dev
   ```

2. **Start the Frontend** (in a new terminal)
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open `http://localhost:5174` in your browser.
