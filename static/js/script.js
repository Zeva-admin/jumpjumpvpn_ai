// static/js/script.js — ОБНОВЛЁННЫЙ
let currentChatId = null;
const chats = JSON.parse(localStorage.getItem('chats')) || {};

document.addEventListener('DOMContentLoaded', () => {
  const messages = document.getElementById('messages');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const newChatBtn = document.getElementById('newChatBtn');
  const chatList = document.getElementById('chatList');

  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
  });

  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  newChatBtn.addEventListener('click', createNewChat);

  if (Object.keys(chats).length === 0) {
    createNewChat();
  } else {
    const ids = Object.keys(chats);
    currentChatId = ids[ids.length - 1];
    renderChat();
  }

  function createNewChat() {
    currentChatId = Date.now().toString();
    chats[currentChatId] = {
      name: `Чат ${Object.keys(chats).length + 1}`,
      messages: []
    };
    messages.innerHTML = '<div class="welcome">Здравствуйте! Чем могу помочь?</div>';
    saveChats();
    renderChatList();
  }

  function sendMessage() {
    const message = messageInput.value.trim();
    if (!message) return;

    if (messages.querySelector('.welcome')) {
      messages.innerHTML = '';
    }

    addMessage('user', message);
    messageInput.value = '';
    messageInput.style.height = 'auto';

    // Сохраняем сообщение пользователя
    chats[currentChatId].messages.push({ role: 'user', content: message });
    saveChats();

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        addMessage('assistant', data.response);
        chats[currentChatId].messages.push({ role: 'assistant', content: data.response });
        saveChats();
      } else {
        addMessage('error', '❌ ' + (data.error || 'Неизвестная ошибка'));
      }
    })
    .catch(err => {
      addMessage('error', '❌ Ошибка сети: ' + err.message);
    });
  }

  function addMessage(role, text) {
    const msg = document.createElement('div');
    msg.className = role === 'user' ? 'message user-message' :
                    role === 'error' ? 'message ai-message' :
                    'message ai-message';

    if (role === 'assistant') {
      msg.innerHTML = formatMessage(text);
      attachCopyListeners(msg);
    } else {
      msg.textContent = text;
    }

    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;
  }

  function formatMessage(text) {
    let clean = text.replace(/\n{3,}/g, '\n\n');
    const codeRegex = /```([\s\S]*?)```/g;
    if (codeRegex.test(clean)) {
      clean = clean.replace(codeRegex, (match, code) => {
        const escaped = escapeHtml(code.trim());
        return `<pre>${escaped}<button class="copy-btn">Копировать</button></pre>`;
      });
    }
    return clean.replace(/\n/g, '<br>');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function attachCopyListeners(container) {
    container.querySelectorAll('.copy-btn').forEach(btn => {
      btn.onclick = () => {
        const code = btn.parentElement.textContent.trim();
        navigator.clipboard.writeText(code).then(() => {
          const orig = btn.textContent;
          btn.textContent = '✅';
          setTimeout(() => btn.textContent = orig, 2000);
        }).catch(err => {
          console.error('Ошибка копирования:', err);
          btn.textContent = '❌';
          setTimeout(() => btn.textContent = 'Копировать', 2000);
        });
      };
    });
  }

  function renderChatList() {
    chatList.innerHTML = '';
    for (const id in chats) {
      const chat = chats[id];
      const el = document.createElement('div');
      el.className = 'chat-item';
      el.innerHTML = `
        <span>${chat.name}</span>
        <button class="delete-btn" data-id="${id}">×</button>
      `;
      el.onclick = () => switchChat(id);
      el.querySelector('.delete-btn').onclick = (e) => {
        e.stopPropagation();
        deleteChat(id);
      };
      chatList.appendChild(el);
    }
  }

  function switchChat(chatId) {
    currentChatId = chatId;
    renderChat();
  }

  function renderChat() {
    messages.innerHTML = '';
    if (!currentChatId || !chats[currentChatId]) return;

    const messagesData = chats[currentChatId].messages;
    messagesData.forEach(msg => {
      addMessage(msg.role === 'user' ? 'user' : 'assistant', msg.content);
    });
    messages.scrollTop = messages.scrollHeight;
  }

  function deleteChat(chatId) {
    if (!confirm('Удалить чат?')) return;
    delete chats[chatId];
    if (currentChatId === chatId) {
      createNewChat();
    } else {
      saveChats();
      renderChatList();
    }
  }

  function saveChats() {
    localStorage.setItem('chats', JSON.stringify(chats));
    renderChatList();
  }
});