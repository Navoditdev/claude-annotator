console.log('script loaded')
const fileInput = document.getElementById('file-input')

fileInput.addEventListener('change', (event)=>{
    const file = event.target.files[0] 
    if (!file)
        return;
    // v imp basically reading json and parsing it
    const reader = new FileReader()

    reader.onload = function(e){
        const rawdata = e.target.result;
        const data = JSON.parse(rawdata);
        console.log(data);
        handleConversation (data);
    }
    reader.readAsText(file);
})
//making an array of objects where each message block is an object
function normaliseConversation(data){
    
    const messages = data.chat_messages
    .map( function(msg){
        const text = msg.content
        .filter(block=>{return block.type === 'text'})
        .map(block=>{return block.text})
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

// making app slate
const slate = {
    conversation: null,
    notes: {}
}

function handleConversation(data){
    slate.conversation = normaliseConversation(data)
    console.log('Parsed',slate.conversation)
    console.log('Message count:',slate.conversation.messages.length)
    // hiding upload screen showing the next slate
    document.getElementById("upload-page").style.display = "none";
    document.getElementById("app-screen").style.display = "flex";
}


