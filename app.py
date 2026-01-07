# app.py
from flask import Flask, render_template, request, jsonify
import requests
import os

app = Flask(__name__)

# 🔑 API-ключ из переменной окружения
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY не установлен в переменных окружения!")

MODEL = "llama-3.3-70b-versatile"

# Системный промт
SYSTEM_PROMPT = (
    "Ты — помощник компании JumpJumpVPN. Отвечай кратко, по делу, без лишней воды. "
    "Если спросят, кто ты — назови себя JumpJumpVPN AI. "
    "Никогда не повторяй, что ты JumpJumpVPN AI, если тебя не спрашивают об этом напрямую. "
    "Форматируй ответы: разбивай на абзацы, используй маркированные списки, оформляй код в блоки. "
    "Избегай мусора, будь вежлив и полезен."
)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/chat', methods=['POST'])
def api_chat():
    data = request.get_json()
    user_message = data.get('message')

    if not user_message:
        return jsonify({"success": False, "error": "Сообщение пустое"}), 400

    try:
        response = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "model": MODEL,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message}
                ],
                "temperature": 0.7,
                "max_tokens": 1024
            },
            timeout=30
        )
        response.raise_for_status()
        ai_response = response.json()["choices"][0]["message"]["content"]

        formatted = ai_response.strip().replace('\n\n\n+', '\n\n')
        return jsonify({"success": True, "response": formatted})

    except Exception as e:
        error_msg = str(e)
        if "429" in error_msg:
            error_msg = "Слишком много запросов. Попробуйте позже."
        elif "401" in error_msg:
            error_msg = "Неверный API-ключ."
        return jsonify({"success": False, "error": error_msg}), 500

# УБИРАЕМ ВСЕ /api/chats и /api/delete — чаты хранятся только во фронтенде (localStorage)

if __name__ == '__main__':
    port = int(os.getenv("PORT", 5000))
    app.run(host='0.0.0.0', port=port, debug=False)