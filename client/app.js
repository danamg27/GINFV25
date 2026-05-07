const API = '/api/events'

// load events on page load
window.onload = () => {
    loadEvents()
}

let isAdmin = true
function toggleRole() {
    isAdmin = !isAdmin

    const btn = document.getElementById('roleToggle')

    if (isAdmin) {
        btn.innerText = 'Admin Mode'
        btn.classList.remove('btn-outline-success')
        btn.classList.add('btn-outline-primary')
    } else {
        btn.innerText = 'Student Mode'
        btn.classList.remove('btn-outline-primary')
        btn.classList.add('btn-outline-success')
    }

    loadEvents()
}

// front end

async function loadEvents() {
    const form = document.getElementById('createForm')
    form.style.display = isAdmin ? 'block' : 'none'
    const res = await fetch(API)
    let events = await res.json()

    // sort by date
    events.sort((a, b) => new Date(a.date) - new Date(b.date))

    // group by month/year
    const grouped = {}

    events.forEach(event => {
        const date = new Date(event.date)
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`

        if (!grouped[key]) {
            grouped[key] = []
        }

        grouped[key].push(event)
    })

    const container = document.getElementById('events')
    container.innerHTML = ''

    // render grouped events
    for (const key in grouped) {
        const [year, month] = key.split('-')

        const monthName = new Date(year, month - 1).toLocaleString('default', {
            month: 'long'
        })

        const eventsInMonth = grouped[key]

        container.innerHTML += `
            <h3 class="mt-4">${monthName} ${year} (${eventsInMonth.length} events)</h3>
            <div class="row" id="group-${key}"></div>
        `

        const groupDiv = document.getElementById(`group-${key}`)

        for (const event of eventsInMonth) {
            const pres = await fetch(`/api/events/${event.id}/participants`)
            const participants = await pres.json()

            const count = participants.length
            const isFull = count >= event.capacity

            groupDiv.innerHTML += `
                <div class="col-md-4 mb-3">
                    <div class="card p-3 h-100">
                        <h5>${event.title}</h5>
                        <p>${event.date} | ${event.location}</p>
                        <p>
                            Participants: <b>${count}</b> / ${event.capacity}
                        </p>
                        ${isAdmin ? `
<button class="btn btn-outline-danger btn-sm me-2 mb-2" onclick="deleteEvent('${event.id}')">
    Delete
</button>
` : ''}

${isAdmin ? `
<button class="btn btn-warning btn-sm me-2 mb-2" onclick="editEvent('${event.id}')">
    Edit
</button>
` : ''}


                        ${isFull
                    ? `<button class="btn btn-secondary btn-sm mb-2" disabled>Event Full</button>`
                    : `<button class="btn btn-success btn-sm mb-2" onclick="openJoinForm('${event.id}')">Join Event</button>`
                }

                        <div id="join-${event.id}" class="mt-2"></div>

                        <hr>
                        <small><b>Participants:</b></small>
                        <ul>
                            ${participants.map(p => `
                                <li>${p.name}</li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            `
        }
    }
}

//edit 

// open edit form
function editEvent(id) {
    const title = prompt("New title:")
    const date = prompt("New date (YYYY-MM-DD):")
    const location = prompt("New location:")
    const capacity = prompt("New capacity:")

    if (!title || !date || !location || !capacity) {
        alert("All fields required")
        return
    }

    fetch(`/api/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title,
            date,
            location,
            capacity: Number(capacity)
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) {
            alert(data.error)
            return
        }

        alert("Event updated successfully")
        loadEvents()
    })
}

// create new event
async function NewEventcreation() {
    console.log("BUTTON CLICKED")

    const title = document.getElementById('title').value
    const date = document.getElementById('date').value
    const location = document.getElementById('location').value
    const capacity = document.getElementById('capacity').value

    console.log({ title, date, location, capacity })

    if (!title || !date || !location || !capacity) {
        alert('Fill all fields')
        return
    }

    const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title,
            date,
            location,
            capacity: Number(capacity)
        })
    })

    const data = await res.json()

    console.log("SERVER RESPONSE:", data)

    if (!res.ok) {
        alert(data.error)
        return
    }

    alert(data.message || 'Event created successfully')

    loadEvents()
}

// delete event
async function deleteEvent(id) {
    await fetch(`${API}/${id}`, {
        method: 'DELETE'
    })

    loadEvents()
}

// open join form for event
function openJoinForm(eventId) {
    const container = document.getElementById(`join-${eventId}`)

    container.innerHTML = `
        <input id="name-${eventId}" class="form-control mb-1" placeholder="Your name">
        <input id="email-${eventId}" class="form-control mb-1" placeholder="Your email">

        <button class="btn btn-primary btn-sm" onclick="joinEvent('${eventId}')">
            Submit
        </button>
    `
}

// join event (participant)
async function joinEvent(eventId) {
    const name = document.getElementById(`name-${eventId}`).value
    const email = document.getElementById(`email-${eventId}`).value

    const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name,
            email,
            eventId: Number(eventId)
        })
    })

    const data = await res.json()

    if (!res.ok) {
        alert(data.error)
        return
    }

    alert('Successfully joined event!')
    loadEvents()
}