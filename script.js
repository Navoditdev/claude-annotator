const fileInput = document.getElementById('file-input')

fileInput.addEventListener('change', function(event) {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = function(e) {
        const rawText = e.target.result
        const data = JSON.parse(rawText)
        handleConversation(data)
    }
    reader.readAsText(file)
})

function normaliseConversation(data) {
    const messages = data.chat_messages
        .map(function(msg) {
            const text = msg.content
                .filter(function(block) { return block.type === 'text' })
                .map(function(block) { return block.text })
                .join('\n')

            return {
                id: msg.uuid,
                role: msg.sender,
                text: text,
                timestamp: msg.created_at
            }
        })
        .filter(function(msg) { return msg.text.trim() !== '' })

    return {
        id: data.uuid,
        title: data.name,
        model: data.model,
        createdAt: data.created_at,
        messages: messages
    }
}

const state = {
    conversation: null,
    notes: {},
    globalNote: ''
}

function handleConversation(rawData) {
    state.conversation = normaliseConversation(rawData)
    document.getElementById('upload-screen').style.display = 'none'
    document.getElementById('app-screen').style.display = 'flex'
    renderConversation()
}

function renderConversation() {
    const container = document.getElementById('messages-container')
    const titleEl = document.getElementById('convo-title')
    const metaEl = document.getElementById('convo-meta')

    titleEl.textContent = state.conversation.title
    metaEl.textContent = state.conversation.model + ' · ' +
        new Date(state.conversation.createdAt).toLocaleDateString()
    container.innerHTML = ''

    state.conversation.messages.forEach(function(msg) {
        const card = createMessageCard(msg)
        container.appendChild(card)
    })
}

function createMessageCard(msg) {
    const card = document.createElement('div')
    card.classList.add('message-card')
    card.classList.add(msg.role === 'human' ? 'message-human' : 'message-assistant')
    card.dataset.messageId = msg.id

    const label = document.createElement('div')
    label.classList.add('message-label')
    label.textContent = msg.role === 'human' ? 'You' : 'Claude'

    const content = document.createElement('div')
    content.classList.add('message-content')
    content.innerHTML = marked.parse(msg.text)

    const noteBtn = document.createElement('button')
    noteBtn.classList.add('add-note-btn')
    noteBtn.textContent = '+ note'
    noteBtn.addEventListener('click', function() {
        openNoteForMessage(msg.id)
    })

    const noteDot = document.createElement('span')
    noteDot.classList.add('note-dot')
    noteDot.id = 'dot-' + msg.id
    noteDot.style.display = state.notes[msg.id] ? 'block' : 'none'
    noteDot.addEventListener('click', function() {
        scrollToNote(msg.id)
    })

    card.appendChild(label)
    card.appendChild(content)
    card.appendChild(noteBtn)
    card.appendChild(noteDot)
    return card
}

function openNoteForMessage(messageId) {
    const existing = document.getElementById('note-' + messageId)
    if (existing) {
        existing.scrollIntoView({ behavior: 'smooth' })
        existing.querySelector('textarea').focus()
        return
    }

    const msg = state.conversation.messages.find(function(m) {
        return m.id === messageId
    })

    const noteEntry = document.createElement('div')
    noteEntry.classList.add('note-entry')
    noteEntry.id = 'note-' + messageId

    const quote = document.createElement('div')
    quote.classList.add('note-quote')
    quote.textContent = msg.text.slice(0, 80) + (msg.text.length > 80 ? '...' : '')

    const textarea = document.createElement('textarea')
    textarea.classList.add('note-textarea')
    textarea.placeholder = 'Add your note here...'
    textarea.value = state.notes[messageId] || ''
    textarea.addEventListener('input', function() {
        state.notes[messageId] = textarea.value
        updateNoteDot(messageId)
    })

    const jumpLink = document.createElement('button')
    jumpLink.classList.add('jump-link')
    jumpLink.textContent = '↑ jump to message'
    jumpLink.addEventListener('click', function() {
        const msgCard = document.querySelector('[data-message-id="' + messageId + '"]')
        msgCard.scrollIntoView({ behavior: 'smooth' })
    })

    noteEntry.appendChild(quote)
    noteEntry.appendChild(textarea)
    noteEntry.appendChild(jumpLink)

    const emptyState = document.getElementById('notes-empty-state')
    if (emptyState) emptyState.remove()

    document.getElementById('message-notes-container').appendChild(noteEntry)
    noteEntry.scrollIntoView({ behavior: 'smooth' })
    textarea.focus()
}

function updateNoteDot(messageId) {
    const dot = document.getElementById('dot-' + messageId)
    if (!dot) return
    dot.style.display = state.notes[messageId] ? 'block' : 'none'
}

function scrollToNote(messageId) {
    const noteEntry = document.getElementById('note-' + messageId)
    if (noteEntry) {
        noteEntry.scrollIntoView({ behavior: 'smooth' })
    } else {
        openNoteForMessage(messageId)
    }
}

document.getElementById('global-note').addEventListener('input', function() {
    state.globalNote = this.value
})

function extractTags(text) {
    const matches = text.match(/#[a-zA-Z][a-zA-Z0-9]*/g)
    return matches ? matches.map(function(t) { return t.slice(1) }) : []
}

function getAllTags() {
    const tags = new Set()
    extractTags(state.globalNote || '').forEach(function(t) { tags.add(t) })
    Object.values(state.notes).forEach(function(noteText) {
        extractTags(noteText).forEach(function(t) { tags.add(t) })
    })
    return Array.from(tags)
}

function generateMarkdown() {
    const conv = state.conversation
    const tags = getAllTags()
    const date = new Date(conv.createdAt).toISOString().split('T')[0]
    let md = ''

    md += '---\n'
    md += 'title: ' + conv.title + '\n'
    md += 'date: ' + date + '\n'
    md += 'model: ' + conv.model + '\n'
    if (tags.length > 0) {
        md += 'tags: [' + tags.join(', ') + ']\n'
    }
    md += '---\n\n'

    if (state.globalNote && state.globalNote.trim()) {
        md += '## Summary\n\n'
        md += state.globalNote.trim() + '\n\n'
        md += '---\n\n'
    }

    const annotatedIds = Object.keys(state.notes).filter(function(id) {
        return state.notes[id].trim() !== ''
    })

    if (annotatedIds.length > 0) {
        md += '## Annotated highlights\n\n'
        conv.messages.forEach(function(msg) {
            if (!state.notes[msg.id] || !state.notes[msg.id].trim()) return
            const role = msg.role === 'human' ? 'You' : 'Claude'
            md += '> **' + role + ':** ' + msg.text.slice(0, 300) +
                (msg.text.length > 300 ? '...' : '') + '\n\n'
            md += state.notes[msg.id].trim() + '\n\n'
            md += '---\n\n'
        })
    }

    return md
}

function downloadMarkdown(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename + '.md'
    link.click()
    URL.revokeObjectURL(url)
}

document.getElementById('export-btn').addEventListener('click', function() {
    openExportModal()
})

function openExportModal() {
    const modal = document.getElementById('export-modal')
    const filenameInput = document.getElementById('export-filename')
    const preview = document.getElementById('export-preview')

    const slug = state.conversation.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')

    filenameInput.value = slug
    preview.textContent = generateMarkdown().slice(0, 500) + '...'
    modal.style.display = 'flex'

    filenameInput.oninput = function() {
        preview.textContent = generateMarkdown().slice(0, 500) + '...'
    }
}

document.getElementById('export-cancel-btn').addEventListener('click', function() {
    document.getElementById('export-modal').style.display = 'none'
})

document.getElementById('export-download-btn').addEventListener('click', function() {
    const filename = document.getElementById('export-filename').value || 'notes'
    const content = generateMarkdown()
    downloadMarkdown(filename, content)
    document.getElementById('export-modal').style.display = 'none'
})
