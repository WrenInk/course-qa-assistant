(() => {
    const STORAGE_KEY_CONFIG = 'qa_assistant_model_config_v1';
    const STORAGE_KEY_ACTIVE_SESSION = 'qa_assistant_active_session_v1';

    const state = {
        skills: [],
        activeSkillId: 'standard_qa',
        maxQuestionLength: 1000,
        maxTitleLength: 50,
        sessions: [],
        activeSessionId: null,
        activeSession: null,
        isStreaming: false,
        abortController: null,
        editingLastUser: false,
        pendingRenameId: null,
        pendingDeleteId: null,
        modelConfig: {
            baseUrl: 'http://localhost:11434',
            apiKey: '',
            modelName: 'qwen2.5:3b'
        }
    };

    const $ = (id) => document.getElementById(id);

    const els = {
        sidebar: $('sidebar'),
        btnNewChat: $('btnNewChat'),
        btnCollapseSidebar: $('btnCollapseSidebar'),
        btnExpandSidebar: $('btnExpandSidebar'),
        sessionList: $('sessionList'),
        btnToggleConfig: $('btnToggleConfig'),
        modelConfigPanel: $('modelConfigPanel'),
        configChevron: $('configChevron'),
        statusDot: $('statusDot'),
        inputBaseUrl: $('inputBaseUrl'),
        inputApiKey: $('inputApiKey'),
        inputModelName: $('inputModelName'),
        btnToggleKeyVis: $('btnToggleKeyVis'),
        btnSaveConfig: $('btnSaveConfig'),
        btnTestConn: $('btnTestConn'),
        btnOpenConsole: $('btnOpenConsole'),
        btnHeaderConsole: $('btnHeaderConsole'),
        skillSelect: $('skillSelect'),
        skillDescBadge: $('skillDescBadge'),
        activeModelPill: $('activeModelPill'),
        networkAlertBanner: $('networkAlertBanner'),
        networkAlertText: $('networkAlertText'),
        btnAlertOpenConfig: $('btnAlertOpenConfig'),
        btnAlertClose: $('btnAlertClose'),
        chatScroll: $('chatScroll'),
        emptyState: $('emptyState'),
        messageList: $('messageList'),
        validationHint: $('validationHint'),
        questionInput: $('questionInput'),
        btnSend: $('btnSend'),
        btnStop: $('btnStop'),
        charCounter: $('charCounter'),
        toastContainer: $('toastContainer'),
        alertModal: $('alertModal'),
        alertModalMessage: $('alertModalMessage'),
        btnAlertModalConfig: $('btnAlertModalConfig'),
        renameModal: $('renameModal'),
        renameInput: $('renameInput'),
        renameError: $('renameError'),
        btnConfirmRename: $('btnConfirmRename'),
        deleteModal: $('deleteModal'),
        deleteModalText: $('deleteModalText'),
        btnConfirmDelete: $('btnConfirmDelete'),
        consoleModal: $('consoleModal'),
        consoleOutput: $('consoleOutput'),
        consoleForm: $('consoleForm'),
        consoleInput: $('consoleInput')
    };

    // ==================== 初始化 ====================
    async function init() {
        loadSavedModelConfig();
        bindEvents();
        await loadMeta();
        await loadSessions();
        updateCharCounter();
    }

    function loadSavedModelConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
            if (raw) {
                const parsed = JSON.parse(raw);
                state.modelConfig = {
                    baseUrl: parsed.baseUrl ?? 'http://localhost:11434',
                    apiKey: parsed.apiKey ?? '',
                    modelName: parsed.modelName ?? 'qwen2.5:3b'
                };
            }
        } catch {
            // ignore corrupted storage
        }
        els.inputBaseUrl.value = state.modelConfig.baseUrl;
        els.inputApiKey.value = state.modelConfig.apiKey;
        els.inputModelName.value = state.modelConfig.modelName;
        refreshModelPill();
    }

    function readConfigFromInputs() {
        return {
            baseUrl: els.inputBaseUrl.value.trim(),
            apiKey: els.inputApiKey.value.trim(),
            modelName: els.inputModelName.value.trim()
        };
    }

    function saveModelConfig(showSuccessToast = true) {
        const cfg = readConfigFromInputs();
        if (!cfg.baseUrl || !cfg.modelName) {
            showToast('请先填写 Base URL 和 Model Name', 'warn');
            return false;
        }
        state.modelConfig = cfg;
        localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(cfg));
        refreshModelPill();
        if (showSuccessToast) {
            showToast('模型配置已保存，下次打开将自动回填', 'success');
        }
        return true;
    }

    function refreshModelPill() {
        const model = state.modelConfig.modelName || '未配置模型';
        els.activeModelPill.textContent = `模型：${model}`;
    }

    async function loadMeta() {
        try {
            const res = await fetch('/api/qa/meta');
            const json = await res.json();
            if (json.success && json.data) {
                state.skills = json.data.skills || [];
                state.activeSkillId = json.data.defaultSkillId || 'standard_qa';
                state.maxQuestionLength = json.data.maxQuestionLength || 1000;
                state.maxTitleLength = json.data.maxTitleLength || 50;
                renderSkillOptions();
            }
        } catch {
            showToast('无法加载系统初始化信息，请检查后端服务是否启动', 'error');
        }
    }

    function renderSkillOptions() {
        els.skillSelect.innerHTML = '';
        state.skills.forEach((s) => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `[${s.badge}] ${s.name}`;
            els.skillSelect.appendChild(opt);
        });
        els.skillSelect.value = state.activeSkillId;
        updateSkillDesc();
    }

    function updateSkillDesc() {
        const current = state.skills.find((s) => s.id === state.activeSkillId);
        els.skillDescBadge.textContent = current ? current.description : '';
    }

    // ==================== 会话管理 ====================
    async function loadSessions() {
        try {
            const res = await fetch('/api/qa/sessions');
            const json = await res.json();
            state.sessions = (json.success && Array.isArray(json.data)) ? json.data : [];
            const savedId = localStorage.getItem(STORAGE_KEY_ACTIVE_SESSION);
            if (state.activeSessionId && state.sessions.some((s) => s.id === state.activeSessionId)) {
                await selectSession(state.activeSessionId);
            } else if (savedId && state.sessions.some((s) => s.id === savedId)) {
                await selectSession(savedId);
            } else if (state.sessions.length > 0) {
                await selectSession(state.sessions[0].id);
            } else {
                state.activeSessionId = null;
                state.activeSession = null;
                renderSessions();
                renderMessages();
            }
        } catch {
            showToast('加载会话列表失败', 'error');
        }
    }

    async function selectSession(sessionId) {
        try {
            const res = await fetch(`/api/qa/sessions/${encodeURIComponent(sessionId)}`);
            const json = await res.json();
            if (json.success && json.data) {
                state.activeSessionId = json.data.id;
                state.activeSession = json.data;
                state.editingLastUser = false;
                localStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, json.data.id);
                if (json.data.skillId && state.skills.some((s) => s.id === json.data.skillId)) {
                    state.activeSkillId = json.data.skillId;
                    els.skillSelect.value = state.activeSkillId;
                    updateSkillDesc();
                }
                renderSessions();
                renderMessages();
            }
        } catch {
            showToast('加载会话详情失败', 'error');
        }
    }

    async function createNewSession() {
        if (state.isStreaming) {
            showToast('当前正在生成回答，请稍候或先停止生成', 'warn');
            return;
        }
        try {
            const res = await fetch('/api/qa/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: '新对话', skillId: state.activeSkillId })
            });
            const json = await res.json();
            if (json.success && json.data) {
                state.sessions.unshift(json.data);
                state.activeSessionId = json.data.id;
                state.activeSession = json.data;
                state.editingLastUser = false;
                localStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, json.data.id);
                hideNetworkAlert();
                renderSessions();
                renderMessages();
                els.questionInput.focus();
            }
        } catch {
            showToast('新建对话失败', 'error');
        }
    }

    function renderSessions() {
        els.sessionList.innerHTML = '';
        if (state.sessions.length === 0) {
            els.sessionList.innerHTML = '<div class="session-empty">暂无历史对话<br>点击上方“新建对话”开始</div>';
            return;
        }
        state.sessions.forEach((session) => {
            const item = document.createElement('div');
            item.className = 'session-item' + (session.id === state.activeSessionId ? ' active' : '');
            item.onclick = () => selectSession(session.id);

            const title = document.createElement('span');
            title.className = 'session-title-text';
            title.textContent = session.title || '新对话';
            title.title = session.title || '新对话';

            // 严格仅保留 3 个小按钮：重命名、导出、删除
            const actions = document.createElement('div');
            actions.className = 'session-actions';

            const btnRename = document.createElement('button');
            btnRename.className = 'session-action-btn';
            btnRename.title = '重命名';
            btnRename.textContent = '✎';
            btnRename.onclick = (e) => {
                e.stopPropagation();
                openRenameModal(session);
            };

            const btnExport = document.createElement('button');
            btnExport.className = 'session-action-btn';
            btnExport.title = '导出为 TXT';
            btnExport.textContent = '⭳';
            btnExport.onclick = (e) => {
                e.stopPropagation();
                exportSession(session.id);
            };

            const btnDelete = document.createElement('button');
            btnDelete.className = 'session-action-btn delete';
            btnDelete.title = '删除会话';
            btnDelete.textContent = '🗑';
            btnDelete.onclick = (e) => {
                e.stopPropagation();
                openDeleteModal(session);
            };

            actions.append(btnRename, btnExport, btnDelete);
            item.append(title, actions);
            els.sessionList.appendChild(item);
        });
    }

    function openRenameModal(session) {
        state.pendingRenameId = session.id;
        els.renameInput.value = session.title || '';
        els.renameError.classList.add('hidden');
        els.renameModal.classList.remove('hidden');
        setTimeout(() => els.renameInput.focus(), 40);
    }

    async function confirmRename() {
        const title = els.renameInput.value.trim();
        if (!title) {
            els.renameError.textContent = '会话名称不能为空';
            els.renameError.classList.remove('hidden');
            return;
        }
        if (title.length > state.maxTitleLength) {
            els.renameError.textContent = `名称不能超过 ${state.maxTitleLength} 个字符`;
            els.renameError.classList.remove('hidden');
            return;
        }
        try {
            const res = await fetch(`/api/qa/sessions/${encodeURIComponent(state.pendingRenameId)}/rename`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title })
            });
            const json = await res.json();
            if (json.success && json.data) {
                const target = state.sessions.find((s) => s.id === state.pendingRenameId);
                if (target) target.title = json.data.title;
                if (state.activeSession && state.activeSession.id === state.pendingRenameId) {
                    state.activeSession.title = json.data.title;
                }
                renderSessions();
                closeModal('renameModal');
                showToast('会话重命名成功', 'success');
            } else {
                els.renameError.textContent = json.message || '重命名失败';
                els.renameError.classList.remove('hidden');
            }
        } catch {
            showToast('重命名请求失败', 'error');
        }
    }

    function openDeleteModal(session) {
        state.pendingDeleteId = session.id;
        els.deleteModalText.textContent = `确定要删除会话“${session.title || '新对话'}”及其本地记录吗？删除后不可恢复。`;
        els.deleteModal.classList.remove('hidden');
    }

    async function confirmDelete() {
        const id = state.pendingDeleteId;
        try {
            const res = await fetch(`/api/qa/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
            const json = await res.json();
            if (json.success) {
                state.sessions = state.sessions.filter((s) => s.id !== id);
                if (state.activeSessionId === id) {
                    state.activeSessionId = null;
                    state.activeSession = null;
                    localStorage.removeItem(STORAGE_KEY_ACTIVE_SESSION);
                    if (state.sessions.length > 0) {
                        await selectSession(state.sessions[0].id);
                    } else {
                        renderSessions();
                        renderMessages();
                    }
                } else {
                    renderSessions();
                }
                closeModal('deleteModal');
                showToast('会话已删除', 'success');
            } else {
                showToast(json.message || '删除失败', 'error');
            }
        } catch {
            showToast('删除会话请求失败', 'error');
        }
    }

    async function exportSession(sessionId) {
        try {
            const res = await fetch(`/api/qa/sessions/${encodeURIComponent(sessionId)}/export`, {
                method: 'POST'
            });
            const json = await res.json();
            if (json.success && json.data) {
                showToast(`导出成功！\n保存路径：${json.data.filePath}`, 'success', 5200);
            } else {
                showToast(json.message || '导出失败', 'warn');
            }
        } catch {
            showToast('导出请求失败，请检查后端服务状态', 'error');
        }
    }

    // ==================== 模型连接测试 ====================
    async function testConnection() {
        if (!saveModelConfig(false)) return;
        els.btnTestConn.disabled = true;
        els.btnTestConn.textContent = '测试中...';
        try {
            const res = await fetch('/api/qa/test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(state.modelConfig)
            });
            const json = await res.json();
            if (json.success) {
                setStatusDot('ok');
                hideNetworkAlert();
                showToast(json.message || '模型连接成功！', 'success');
            } else {
                setStatusDot('err');
                showToast(json.message || '模型连接失败', 'error', 4500);
            }
        } catch {
            setStatusDot('err');
            showToast('连接测试失败：无法访问后端服务或网络异常', 'error', 4500);
        } finally {
            els.btnTestConn.disabled = false;
            els.btnTestConn.textContent = '测试连接';
        }
    }

    function setStatusDot(mode) {
        els.statusDot.className = `status-dot ${mode}`;
    }

    // ==================== 渲染消息流（含编辑上一轮 + 重试） ====================
    function renderMessages() {
        const messages = state.activeSession?.messages || [];
        if (messages.length === 0) {
            els.emptyState.classList.remove('hidden');
            els.messageList.innerHTML = '';
            return;
        }
        els.emptyState.classList.add('hidden');
        els.messageList.innerHTML = '';

        const lastUserIdx = findLastIndex(messages, (m) => m.role === 'user');
        const lastModelIdx = findLastIndex(messages, (m) => m.role === 'model');

        messages.forEach((msg, idx) => {
            const isLastUser = idx === lastUserIdx;
            const isLastModel = idx === lastModelIdx;
            els.messageList.appendChild(buildMessageElement(msg, isLastUser, isLastModel));
        });
        scrollToBottom();
    }

    function buildMessageElement(msg, isLastUser, isLastModel) {
        const row = document.createElement('div');
        row.className = `msg-row ${msg.role}`;

        if (msg.role === 'user') {
            const body = document.createElement('div');
            body.className = 'msg-body';

            if (isLastUser && state.editingLastUser) {
                const editBox = document.createElement('div');
                editBox.className = 'inline-edit-box';
                const ta = document.createElement('textarea');
                ta.className = 'inline-edit-textarea';
                ta.value = msg.content || '';
                const actions = document.createElement('div');
                actions.className = 'inline-edit-actions';

                const btnCancel = document.createElement('button');
                btnCancel.className = 'btn-secondary';
                btnCancel.textContent = '取消';
                btnCancel.onclick = () => {
                    state.editingLastUser = false;
                    renderMessages();
                };

                const btnResend = document.createElement('button');
                btnResend.className = 'btn-primary';
                btnResend.textContent = '保存并重新生成';
                btnResend.onclick = () => {
                    const edited = ta.value.trim();
                    const err = validateQuestionText(edited);
                    if (err) {
                        showToast(err, 'warn');
                        return;
                    }
                    state.editingLastUser = false;
                    sendQuestion(edited, true);
                };

                actions.append(btnCancel, btnResend);
                editBox.append(ta, actions);
                body.appendChild(editBox);
                setTimeout(() => ta.focus(), 30);
            } else {
                const bubble = document.createElement('div');
                bubble.className = 'msg-bubble-user';
                bubble.textContent = msg.content || '';
                body.appendChild(bubble);

                const meta = document.createElement('div');
                meta.className = 'msg-meta-row';
                const timeSpan = document.createElement('span');
                timeSpan.textContent = msg.timestamp || '';
                meta.appendChild(timeSpan);

                if (isLastUser && !state.isStreaming) {
                    const btnEdit = document.createElement('button');
                    btnEdit.className = 'msg-action-btn';
                    btnEdit.textContent = '✎ 编辑上一轮提问';
                    btnEdit.onclick = () => {
                        state.editingLastUser = true;
                        renderMessages();
                    };
                    meta.appendChild(btnEdit);
                }
                body.appendChild(meta);
            }

            row.appendChild(body);
        } else {
            const avatar = document.createElement('div');
            avatar.className = `msg-avatar ${msg.degraded ? 'degraded' : 'model'}`;
            avatar.textContent = msg.degraded ? '!' : 'AI';

            const body = document.createElement('div');
            body.className = 'msg-body';

            const bubble = document.createElement('div');
            bubble.className = `msg-bubble-model md-content${msg.degraded ? ' degraded' : ''}`;
            bubble.innerHTML = renderMarkdown(msg.content || '');
            bindCodeCopyButtons(bubble);
            body.appendChild(bubble);

            const meta = document.createElement('div');
            meta.className = 'msg-meta-row';
            const info = document.createElement('span');
            info.textContent = `${msg.modelName || state.modelConfig.modelName} · ${msg.timestamp || ''}`;
            meta.appendChild(info);

            if (isLastModel && !state.isStreaming) {
                const btnRetry = document.createElement('button');
                btnRetry.className = 'msg-action-btn' + (msg.degraded ? ' retry-strong' : '');
                btnRetry.textContent = msg.degraded ? '↻ 超时/失败重试' : '↻ 重新生成';
                btnRetry.onclick = () => retryLastTurn();
                meta.appendChild(btnRetry);
            }
            body.appendChild(meta);
            row.append(avatar, body);
        }

        return row;
    }

    function retryLastTurn() {
        const messages = state.activeSession?.messages || [];
        const lastUserIdx = findLastIndex(messages, (m) => m.role === 'user');
        if (lastUserIdx < 0) {
            showToast('没有可重试的上一轮提问', 'warn');
            return;
        }
        sendQuestion(messages[lastUserIdx].content, true);
    }

    // ==================== SSE 流式发送与降级处理 ====================
    async function sendQuestion(customQuestion = null, replaceLastTurn = false) {
        if (state.isStreaming) return;

        const question = customQuestion !== null ? customQuestion : els.questionInput.value.trim();
        const qErr = validateQuestionText(question);
        if (qErr) {
            showValidationHint(qErr);
            return;
        }
        hideValidationHint();

        if (!saveModelConfig(false)) {
            openConfigPanel();
            return;
        }

        if (customQuestion === null) {
            els.questionInput.value = '';
            autoResizeTextarea();
            updateCharCounter();
        }

        hideNetworkAlert();
        setStreamingState(true);

        // 本地乐观渲染：若为替换上一轮，先在视图上移除最后一轮
        if (!state.activeSession) {
            state.activeSession = { id: state.activeSessionId, title: '新对话', messages: [] };
        }
        if (replaceLastTurn) {
            const msgs = state.activeSession.messages;
            while (msgs.length > 0 && msgs[msgs.length - 1].role !== 'user') msgs.pop();
            if (msgs.length > 0 && msgs[msgs.length - 1].role === 'user') msgs.pop();
        }

        const tempUserMsg = {
            role: 'user',
            content: question,
            timestamp: formatNow(),
            skillId: state.activeSkillId
        };
        state.activeSession.messages.push(tempUserMsg);
        renderMessages();

        // 追加流式 AI 占位气泡
        const streamRow = document.createElement('div');
        streamRow.className = 'msg-row model';
        streamRow.innerHTML = `
            <div class="msg-avatar model">AI</div>
            <div class="msg-body">
                <div class="msg-bubble-model md-content" id="streamingBubble">
                    <span class="streaming-cursor"></span>
                </div>
            </div>
        `;
        els.messageList.appendChild(streamRow);
        const streamingBubble = streamRow.querySelector('#streamingBubble');
        scrollToBottom();

        const controller = new AbortController();
        state.abortController = controller;
        let accumulated = '';
        let receivedTerminalEvent = false;

        try {
            const response = await fetch('/api/qa/ask/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    sessionId: state.activeSessionId,
                    question,
                    skillId: state.activeSkillId,
                    modelConfig: state.modelConfig,
                    replaceLastTurn
                })
            });

            if (!response.ok || !response.body) {
                throw new Error(`HTTP ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });

                const frames = buffer.split(/\r?\n\r?\n/);
                buffer = frames.pop() || '';

                for (const frame of frames) {
                    const parsed = parseSseFrame(frame);
                    if (!parsed) continue;

                    if (parsed.event === 'meta') {
                        state.activeSessionId = parsed.data.sessionId;
                        state.activeSession.id = parsed.data.sessionId;
                        state.activeSession.title = parsed.data.sessionTitle;
                        localStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, parsed.data.sessionId);
                        syncSessionSummary(parsed.data.sessionId, parsed.data.sessionTitle);
                    } else if (parsed.event === 'chunk') {
                        accumulated += parsed.data.content || '';
                        streamingBubble.innerHTML = renderMarkdown(accumulated) + '<span class="streaming-cursor"></span>';
                        scrollToBottom();
                    } else if (parsed.event === 'done') {
                        receivedTerminalEvent = true;
                        setStatusDot('ok');
                        state.activeSession.messages.push(parsed.data.modelMessage);
                        syncSessionSummary(parsed.data.sessionId, parsed.data.sessionTitle);
                    } else if (parsed.event === 'degraded') {
                        receivedTerminalEvent = true;
                        setStatusDot('err');
                        state.activeSession.messages.push(parsed.data.modelMessage);
                        showNetworkAlert(parsed.data.reason || '模型服务暂时不可用');
                    } else if (parsed.event === 'validation_error') {
                        receivedTerminalEvent = true;
                        state.activeSession.messages.pop();
                        showValidationHint(parsed.data.message || '输入校验未通过');
                    }
                }
            }

            if (!receivedTerminalEvent && accumulated) {
                state.activeSession.messages.push({
                    role: 'model',
                    content: accumulated,
                    timestamp: formatNow(),
                    modelName: state.modelConfig.modelName,
                    degraded: false
                });
            }
        } catch (err) {
            if (err.name === 'AbortError') {
                if (accumulated) {
                    state.activeSession.messages.push({
                        role: 'model',
                        content: accumulated + '\n\n> *（已手动停止生成）*',
                        timestamp: formatNow(),
                        modelName: state.modelConfig.modelName,
                        degraded: false
                    });
                }
                showToast('已停止生成', 'warn');
            } else {
                setStatusDot('err');
                const reason = '网络连接中断或后端服务不可达，请检查网络及服务状态。';
                showNetworkAlert(reason);
                state.activeSession.messages.push({
                    role: 'model',
                    content: `> **服务降级提示**：${reason}\n\n您可以检查模型配置后点击下方 **“超时/失败重试”** 重新发送本轮问题。`,
                    timestamp: formatNow(),
                    modelName: state.modelConfig.modelName,
                    degraded: true
                });
            }
        } finally {
            setStreamingState(false);
            state.abortController = null;
            renderSessions();
            renderMessages();
        }
    }

    function parseSseFrame(frame) {
        const lines = frame.split(/\r?\n/);
        let eventName = 'message';
        const dataLines = [];
        for (const line of lines) {
            if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
            }
        }
        if (dataLines.length === 0) return null;
        try {
            return { event: eventName, data: JSON.parse(dataLines.join('\n')) };
        } catch {
            return null;
        }
    }

    function syncSessionSummary(sessionId, title) {
        const idx = state.sessions.findIndex((s) => s.id === sessionId);
        if (idx >= 0) {
            state.sessions[idx].title = title;
            const [item] = state.sessions.splice(idx, 1);
            state.sessions.unshift(item);
        } else {
            state.sessions.unshift({ id: sessionId, title: title || '新对话', messages: [] });
        }
        renderSessions();
    }

    function setStreamingState(streaming) {
        state.isStreaming = streaming;
        els.btnSend.classList.toggle('hidden', streaming);
        els.btnStop.classList.toggle('hidden', !streaming);
        els.questionInput.disabled = streaming;
    }

    // ==================== 输入合法性校验 ====================
    function validateQuestionText(text) {
        if (!text || text.trim().length === 0) {
            return '提问内容不能为空，请输入课程相关问题后再发送。';
        }
        if (text.trim().length > state.maxQuestionLength) {
            return `输入过长（当前 ${text.trim().length} 字，上限 ${state.maxQuestionLength} 字），请精简后重试。`;
        }
        return null;
    }

    function updateCharCounter() {
        const len = els.questionInput.value.trim().length;
        els.charCounter.textContent = `${len} / ${state.maxQuestionLength}`;
        const over = len > state.maxQuestionLength;
        els.charCounter.classList.toggle('over-limit', over);
        if (over) {
            showValidationHint(`输入已超过上限 ${state.maxQuestionLength} 字，请精简后再发送。`);
        } else {
            hideValidationHint();
        }
    }

    function showValidationHint(msg) {
        els.validationHint.textContent = msg;
        els.validationHint.classList.remove('hidden');
    }

    function hideValidationHint() {
        els.validationHint.classList.add('hidden');
    }

    // ==================== 自定义 Alert 弹窗 & 横幅 ====================
    function showNetworkAlert(reason) {
        els.networkAlertText.textContent = reason;
        els.networkAlertBanner.classList.remove('hidden');
        els.alertModalMessage.textContent = reason;
        els.alertModal.classList.remove('hidden');
    }

    function hideNetworkAlert() {
        els.networkAlertBanner.classList.add('hidden');
    }

    function openConfigPanel() {
        els.sidebar.classList.remove('collapsed');
        els.btnExpandSidebar.classList.add('hidden');
        els.modelConfigPanel.classList.remove('hidden');
        els.configChevron.classList.remove('collapsed');
        els.inputBaseUrl.focus();
    }

    // ==================== Toast 通知 ====================
    function showToast(message, type = 'info', duration = 3200) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        els.toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.25s';
            setTimeout(() => toast.remove(), 260);
        }, duration);
    }

    // ==================== 网页终端面板 ====================
    function openConsoleModal() {
        els.consoleModal.classList.remove('hidden');
        if (!els.consoleOutput.dataset.initialized) {
            els.consoleOutput.dataset.initialized = '1';
            appendConsoleLine('欢迎使用【智能课程知识点答疑助手】内置 Web 控制台。输入 help 查看菜单指令，或直接输入课程问题。', 'sys');
        }
        setTimeout(() => els.consoleInput.focus(), 40);
    }

    function appendConsoleLine(text, cls = '') {
        const div = document.createElement('div');
        div.className = `console-line ${cls}`;
        div.textContent = text;
        els.consoleOutput.appendChild(div);
        els.consoleOutput.scrollTop = els.consoleOutput.scrollHeight;
    }

    async function handleConsoleSubmit(e) {
        e.preventDefault();
        const cmd = els.consoleInput.value.trim();
        if (!cmd) return;
        els.consoleInput.value = '';
        appendConsoleLine(`qa> ${cmd}`, 'cmd');

        saveModelConfig(false);
        els.consoleInput.disabled = true;
        try {
            const res = await fetch('/api/qa/console/exec', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    command: cmd,
                    sessionId: state.activeSessionId,
                    skillId: state.activeSkillId,
                    modelConfig: state.modelConfig
                })
            });
            const json = await res.json();
            if (json.success && json.data) {
                const d = json.data;
                if (d.clearScreen) {
                    els.consoleOutput.innerHTML = '';
                } else if (d.output) {
                    appendConsoleLine(d.output, d.degraded ? 'degraded' : '');
                }
                if (d.exportedPath) {
                    showToast(`终端导出成功！\n路径：${d.exportedPath}`, 'success', 4800);
                }
                if (d.skillId && d.skillId !== state.activeSkillId) {
                    state.activeSkillId = d.skillId;
                    els.skillSelect.value = d.skillId;
                    updateSkillDesc();
                }
                if (d.syncUi) {
                    if (d.sessionId) state.activeSessionId = d.sessionId;
                    await loadSessions();
                }
            } else {
                appendConsoleLine(json.message || '执行失败', 'degraded');
            }
        } catch {
            appendConsoleLine('终端执行失败：无法连接后端服务', 'degraded');
        } finally {
            els.consoleInput.disabled = false;
            els.consoleInput.focus();
        }
    }

    // ==================== 零依赖安全 Markdown 渲染器 ====================
    function renderMarkdown(raw) {
        if (!raw) return '';
        const codeBlocks = [];
        let text = raw.replace(/\r\n/g, '\n');

        // 先提取多行代码块（兼容流式尚未闭合的代码块）
        text = text.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)(```|$)/g, (_, lang, code) => {
            const idx = codeBlocks.length;
            codeBlocks.push({ lang: lang || 'code', code });
            return `@@CODEBLOCK_${idx}@@`;
        });

        text = escapeHtml(text);

        // 按行转换标题、引用、列表
        const lines = text.split('\n');
        const out = [];
        let inUl = false;
        let inOl = false;

        const closeLists = () => {
            if (inUl) { out.push('</ul>'); inUl = false; }
            if (inOl) { out.push('</ol>'); inOl = false; }
        };

        for (const line of lines) {
            if (/^@@CODEBLOCK_\d+@@$/.test(line.trim())) {
                closeLists();
                out.push(line.trim());
                continue;
            }
            const h3 = line.match(/^###\s+(.+)$/);
            const h2 = line.match(/^##\s+(.+)$/);
            const h1 = line.match(/^#\s+(.+)$/);
            const bq = line.match(/^&gt;\s?(.*)$/);
            const ul = line.match(/^\s*[-*]\s+(.+)$/);
            const ol = line.match(/^\s*\d+\.\s+(.+)$/);

            if (h3) {
                closeLists();
                out.push(`<h3>${formatInline(h3[1])}</h3>`);
            } else if (h2) {
                closeLists();
                out.push(`<h2>${formatInline(h2[1])}</h2>`);
            } else if (h1) {
                closeLists();
                out.push(`<h1>${formatInline(h1[1])}</h1>`);
            } else if (bq) {
                closeLists();
                out.push(`<blockquote>${formatInline(bq[1])}</blockquote>`);
            } else if (ul) {
                if (inOl) { out.push('</ol>'); inOl = false; }
                if (!inUl) { out.push('<ul>'); inUl = true; }
                out.push(`<li>${formatInline(ul[1])}</li>`);
            } else if (ol) {
                if (inUl) { out.push('</ul>'); inUl = false; }
                if (!inOl) { out.push('<ol>'); inOl = true; }
                out.push(`<li>${formatInline(ol[1])}</li>`);
            } else if (line.trim() === '') {
                closeLists();
            } else {
                closeLists();
                out.push(`<p>${formatInline(line)}</p>`);
            }
        }
        closeLists();

        let html = out.join('\n');
        html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_, idxStr) => {
            const block = codeBlocks[Number(idxStr)];
            const escapedCode = escapeHtml(block.code);
            return `<div class="code-block-wrap">
                <div class="code-block-head">
                    <span>${escapeHtml(block.lang)}</span>
                    <button type="button" class="btn-copy-code">复制代码</button>
                </div>
                <pre><code>${escapedCode}</code></pre>
            </div>`;
        });
        return html;
    }

    function formatInline(str) {
        return str
            .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>');
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function bindCodeCopyButtons(container) {
        container.querySelectorAll('.btn-copy-code').forEach((btn) => {
            btn.onclick = async () => {
                const code = btn.closest('.code-block-wrap')?.querySelector('code')?.textContent || '';
                try {
                    await navigator.clipboard.writeText(code);
                    btn.textContent = '已复制 ✓';
                    setTimeout(() => { btn.textContent = '复制代码'; }, 1500);
                } catch {
                    showToast('复制失败，请手动选中代码复制', 'warn');
                }
            };
        });
    }

    // ==================== 事件绑定与辅助函数 ====================
    function bindEvents() {
        els.btnNewChat.onclick = createNewSession;

        els.btnCollapseSidebar.onclick = () => {
            els.sidebar.classList.add('collapsed');
            els.btnExpandSidebar.classList.remove('hidden');
        };
        els.btnExpandSidebar.onclick = () => {
            els.sidebar.classList.remove('collapsed');
            els.btnExpandSidebar.classList.add('hidden');
        };

        els.btnToggleConfig.onclick = () => {
            els.modelConfigPanel.classList.toggle('hidden');
            els.configChevron.classList.toggle('collapsed');
        };

        els.btnToggleKeyVis.onclick = () => {
            els.inputApiKey.type = els.inputApiKey.type === 'password' ? 'text' : 'password';
        };

        document.querySelectorAll('.preset-chip').forEach((chip) => {
            chip.onclick = () => {
                if (chip.dataset.preset === 'ollama') {
                    els.inputBaseUrl.value = 'http://localhost:11434';
                    els.inputApiKey.value = '';
                    els.inputModelName.value = 'qwen2.5:3b';
                } else if (chip.dataset.preset === 'deepseek') {
                    els.inputBaseUrl.value = 'https://api.deepseek.com/v1';
                    els.inputModelName.value = 'deepseek-chat';
                }
                saveModelConfig(false);
                showToast('已填充预设，请核对后点击“保存配置”或“测试连接”', 'info');
            };
        });

        els.btnSaveConfig.onclick = () => saveModelConfig(true);
        els.btnTestConn.onclick = testConnection;
        els.activeModelPill.onclick = openConfigPanel;

        els.skillSelect.onchange = () => {
            state.activeSkillId = els.skillSelect.value;
            updateSkillDesc();
            showToast(`已切换 Skill：${els.skillSelect.options[els.skillSelect.selectedIndex].text}`, 'info', 2000);
        };

        els.btnSend.onclick = () => sendQuestion();
        els.btnStop.onclick = () => state.abortController?.abort();

        els.questionInput.addEventListener('input', () => {
            autoResizeTextarea();
            updateCharCounter();
        });
        els.questionInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendQuestion();
            }
        });

        document.querySelectorAll('.quick-card').forEach((card) => {
            card.onclick = () => sendQuestion(card.dataset.prompt);
        });

        els.btnAlertOpenConfig.onclick = openConfigPanel;
        els.btnAlertClose.onclick = hideNetworkAlert;
        els.btnAlertModalConfig.onclick = () => {
            closeModal('alertModal');
            openConfigPanel();
        };

        els.btnConfirmRename.onclick = confirmRename;
        els.renameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') confirmRename();
        });
        els.btnConfirmDelete.onclick = confirmDelete;

        els.btnOpenConsole.onclick = openConsoleModal;
        els.btnHeaderConsole.onclick = openConsoleModal;
        els.consoleForm.addEventListener('submit', handleConsoleSubmit);

        document.querySelectorAll('[data-close-modal]').forEach((btn) => {
            btn.onclick = () => closeModal(btn.dataset.closeModal);
        });
        document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
            backdrop.onclick = (e) => {
                if (e.target === backdrop) backdrop.classList.add('hidden');
            };
        });
    }

    function closeModal(id) {
        $(id)?.classList.add('hidden');
    }

    function autoResizeTextarea() {
        els.questionInput.style.height = 'auto';
        els.questionInput.style.height = Math.min(els.questionInput.scrollHeight, 180) + 'px';
    }

    function scrollToBottom() {
        els.chatScroll.scrollTop = els.chatScroll.scrollHeight;
    }

    function findLastIndex(arr, predicate) {
        for (let i = arr.length - 1; i >= 0; i--) {
            if (predicate(arr[i])) return i;
        }
        return -1;
    }

    function formatNow() {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }

    init();
})();
