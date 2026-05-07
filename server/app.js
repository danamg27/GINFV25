const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

const DATA_FILE = path.join(__dirname, 'data', 'events.json');

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Helper: read data
function readEvents() {
  const data = fs.readFileSync(DATA_FILE);
  return JSON.parse(data);
}

// Helper: write data
function writeEvents(events) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(events, null, 2));
}

// TEST
app.get('/api', (req, res) => {
  res.json({ message: 'API is working 🚀' });
});


// GET  EVENTS
app.get('/api/events', (req, res) => {
  const events = readEvents();
  res.json(events);
});


// CREATE EVENT

app.post('/api/events', (req, res) => {
  const { title, date, location, capacity } = req.body;

  if (!title || !date || !location || !capacity) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const events = readEvents();

  // check duplicate event
  const exists = events.find(
    e =>
      e.title.toLowerCase() === title.toLowerCase() &&
      e.date === date &&
      e.location.toLowerCase() === location.toLowerCase()
  );

  if (exists) {
    return res.status(400).json({ error: 'Event already exists' });
  }

  const newEvent = {
    id: Date.now(),
    title,
    date,
    location,
    capacity: Number(capacity)
  };

  events.push(newEvent);
  writeEvents(events);

  res.status(201).json({ message: 'Event created successfully', event: newEvent });
});


//PARTICIPANTS

const PARTICIPANTS_FILE = path.join(__dirname, 'data', 'participants.json');

function readParticipants() {
  const data = fs.readFileSync(PARTICIPANTS_FILE);
  return JSON.parse(data);
}

function writeParticipants(data) {
  fs.writeFileSync(PARTICIPANTS_FILE, JSON.stringify(data, null, 2));
}
//Create participant
app.post('/api/participants', (req, res) => {
  const { name, email, eventId } = req.body;

  const eventIdNum = Number(eventId);

  const participants = readParticipants();
  const events = readEvents();

  const event = events.find(e => e.id === eventIdNum);

  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const alreadyRegistered = participants.find(
    p => p.eventId === eventIdNum && p.email === email
  );

  if (alreadyRegistered) {
    return res.status(400).json({ error: 'Already registered' });
  }

  const count = participants.filter(
    p => Number(p.eventId) === eventIdNum
  ).length;

  if (count >= event.capacity) {
    return res.status(400).json({ error: 'Event is full' });
  }

  const newParticipant = {
    id: Date.now(),
    name,
    email,
    eventId: eventIdNum
  };

  participants.push(newParticipant);
  writeParticipants(participants);

  res.status(201).json(newParticipant);
});


app.get('/api/events/:id/participants', (req, res) => {
  const eventId = Number(req.params.id);

  const participants = readParticipants();

  const result = participants.filter(
    p => Number(p.eventId) === eventId
  );

  res.json(result);
});


app.delete('/api/participants/:id', (req, res) => {
  const id = req.params.id;

  let participants = readParticipants();

  const filtered = participants.filter(p => p.id !== id);

  if (filtered.length === participants.length) {
    return res.status(404).json({ error: 'Participant not found' });
  }

  writeParticipants(filtered);

  res.json({ message: 'Participant removed' });
});

//starting the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});