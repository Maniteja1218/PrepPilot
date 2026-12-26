# PrepPilot

[Try PrepPilot](https://prep-pilot-jade.vercel.app) · [Local setup](#local-setup)

PrepPilot is a text-based mock interview app for desktop browsers. Practice a technical topic or an HR interview, answer adaptive questions, and review your responses alongside feedback and sample answers.

The first request after a period of inactivity may take about a minute while the free Render server wakes up.

## Interview workflow

1. **Configure a session.** Choose Technical or HR, select Beginner, Intermediate, or Advanced, and pick 5, 10, or 25 questions. For technical interviews, enter a topic such as Python or machine learning.
2. **Answer one question at a time.** Gemini can ask a follow-up based on your response. After one follow-up, the interview moves to a new main question.
3. **Resume later.** Submitted answers are saved. Open Incomplete Interviews to continue at the next unanswered question. Unsubmitted drafts are not saved.
4. **Review your results.** Complete the session or end it early after submitting an answer. Open Past Interviews to see your score, areas for improvement, and a question-by-question review.

The dashboard shows interview counts and the three most recent sessions. Starting another interview on the same topic creates a separate session. PrepPilot uses up to 50 distinct questions from 10 recent matching interviews to reduce repetition.

## How scoring works

Gemini returns structured feedback, a sample answer, and a score out of 10 for each submitted response. The server assigns zero to recognized non-answers such as `idk` or `skip` and requests a fresh main question if the session continues.

The report rounds the total points earned as a percentage of the maximum points for submitted answers. For example, scores of 8, 7, and 0 for a submitted skip give **50%**. If you end a five-question session there, the two unattempted questions are excluded.

AI feedback can be inaccurate. Questions and answers are sent to Gemini for evaluation, so avoid entering confidential information.

## Architecture

| Layer | Tools and responsibilities |
| --- | --- |
| Frontend | React, Vite, React Router, CSS, and Lucide icons handle navigation, interview forms, and reports. |
| API | Node.js and Express validate requests, manage sessions, and call Gemini through `@google/genai`. |
| Data | MongoDB Atlas and Mongoose store users, interview progress, and reports. |
| Authentication | bcrypt hashes passwords. JWTs expire after one hour, and interview queries are scoped to the signed-in user. |
| Hosting | Vercel serves the client and Render runs the API. |

## Local setup

Use a recent Node.js LTS release with npm, Git, a MongoDB Atlas connection string, and a Gemini API key with access to a model that supports structured output. For Atlas, allow your development machine's current public IP address.

### 1. Clone and install

Run these commands in PowerShell for a fresh checkout.

```powershell
git clone https://github.com/Maniteja1218/PrepPilot.git
Set-Location PrepPilot
npm --prefix server ci
npm --prefix client ci
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

### 2. Configure the environment

Edit `server/.env` and replace the placeholders with your own values. Percent-encode special characters in the database password when embedding it in the URI. For example, `@` becomes `%40`.

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=<your MongoDB connection string>
JWT_SECRET=<generated secret>
GEMINI_API_KEY=<your Gemini API key>
GEMINI_MODEL=<model ID available to your API key>
```

Generate a random JWT secret locally and paste the output into `JWT_SECRET`.

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Set `client/.env` to the local API base URL.

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Keep both `.env` files out of Git. Values prefixed with `VITE_` are visible in the browser, so keep all credentials on the server.

### 3. Start both services

Open two terminals in the repository root. Start the API in the first terminal.

```powershell
npm --prefix server run dev
```

Once MongoDB connects, start the client in the second terminal.

```powershell
npm --prefix client run dev
```

Open [PrepPilot locally](http://localhost:5173). The [API root](http://localhost:5000/) should display “Welcome to PrepPilot API!”

### 4. Check the frontend

```powershell
npm --prefix client run lint
npm --prefix client run build
```

To check the full workflow, start a five-question interview, submit an answer, leave, and resume. Finish the session and confirm that the report appears in Past Interviews.
