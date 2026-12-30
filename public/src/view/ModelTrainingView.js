import { View, escapeHtml } from './View.js';

export class ModelView extends View {
    #trainModelBtn = document.querySelector('#trainModelBtn');
    #runRecommendationBtn = document.querySelector('#runRecommendationBtn');
    #allUsersLikesList = document.querySelector('#allUsersLikesList');
    #progressBar = document.querySelector('.progress-bar');
    #resetModelBtn = document.querySelector('#resetModelBtn');
    #onResetModel;
    #onTrainModel;
    #onRunRecommendation;

    constructor() {
        super();
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        this.#trainModelBtn.addEventListener('click', () => {
            if (this.#onTrainModel) this.#onTrainModel();
        });

        this.#runRecommendationBtn.addEventListener('click', () => {
            if (this.#onRunRecommendation) this.#onRunRecommendation();
        });

        this.#resetModelBtn.addEventListener('click', () => {
            if (this.#onResetModel) this.#onResetModel();
        });

        document.querySelector('#likesDiv').addEventListener('click', () => {
            const list = this.#allUsersLikesList;
            const arrow = document.querySelector('#likesArrow');
            if (list.style.display === 'none') {
                list.style.display = 'block';
                arrow.classList.replace('bi-chevron-down', 'bi-chevron-up');
            } else {
                list.style.display = 'none';
                arrow.classList.replace('bi-chevron-up', 'bi-chevron-down');
            }
        });
    }

    registerTrainModelCallback(callback) {
        this.#onTrainModel = callback;
    }

    registerRunRecommendationCallback(callback) {
        this.#onRunRecommendation = callback;
    }

    registerResetModelCallback(callback) {
        this.#onResetModel = callback;
    }

    resetModelState() {
        this.#progressBar.style.width = '0%';
        this.#progressBar.innerText = '0%';
        this.#trainModelBtn.innerHTML = '<i class="bi bi-cpu"></i> Train Model';
        this.#trainModelBtn.classList.replace('btn-success', 'btn-primary');
        this.#runRecommendationBtn.disabled = true;
        const evaluation = document.querySelector('#evaluationResult');
        if (evaluation) evaluation.innerHTML = '<span class="text-muted">Modelo removido. Treine novamente.</span>';
    }

    renderTrainingError(message) {
        this.#trainModelBtn.disabled = false;
        this.#resetModelBtn.disabled = false;
        const el = document.querySelector('#evaluationResult');
        if (el) el.innerHTML = `<span class="text-danger">Falha no modelo: ${escapeHtml(message)}</span>`;
    }

    updateTrainingProgress({ progress }) {
        // Evita reset ou novo treino enquanto o Worker está treinando
        const training = progress < 100;
        this.#trainModelBtn.disabled = training;
        this.#resetModelBtn.disabled = training;
        this.#progressBar.style.width = `${progress}%`;
        this.#progressBar.innerText = `${progress}%`;
        
        if (progress === 100) {
            this.#trainModelBtn.innerHTML = '<i class="bi bi-check-circle"></i> Trained';
            this.#trainModelBtn.classList.replace('btn-primary', 'btn-success');
        }
    }

    renderEvaluation(metrics) {
        const el = document.querySelector('#evaluationResult');
        if (!el) return;
        if (!metrics) {
            el.innerHTML = '<span class="text-muted">Avaliação indisponível: nenhum usuário com 2 ou mais curtidas.</span>';
            return;
        }
        const pct = (v) => `${(v * 100).toFixed(1)}%`;
        const cache = metrics.fromCache ? ' (modelo carregado do IndexedDB)' : '';
        el.innerHTML = `
            <strong>Avaliação (precision@${metrics.k}, ${metrics.testUsers} usuários de teste)</strong>${cache}<br>
            MLP: <strong>${pct(metrics.precisionMLP)}</strong> &middot;
            Popularidade (baseline): <strong>${pct(metrics.precisionBaseline)}</strong>
        `;
    }

    renderTrainingHistory(entries) {
        const el = document.querySelector('#historyList');
        if (!el) return;
        if (!entries.length) {
            el.innerHTML = '<p class="text-muted fst-italic">Nenhum treino registrado.</p>';
            return;
        }
        el.innerHTML = entries.map(({ date, samples, accuracy, loss }) => `
            <div class="border-bottom py-1">
                <strong>${new Date(date).toLocaleString('pt-BR')}</strong><br>
                ${samples} amostras &middot; acurácia ${(accuracy * 100).toFixed(1)}% &middot; perda ${Number(loss).toFixed(4)}
            </div>
        `).join('');
    }

    enableRecommendButton() {
        this.#runRecommendationBtn.disabled = false;
    }

    disableRecommendButton() {
        this.#runRecommendationBtn.disabled = true;
    }

    renderAllUsersLikes(users) {
        const html = users.map(user => `
            <div class="user-data mb-2 p-2 border rounded">
                <strong>${escapeHtml(user.name)} (Age: ${user.age})</strong>
                <ul class="mb-0">
                    ${(user.likes || []).map(m => `<li>${escapeHtml(m.name)} (${escapeHtml(m.genre)})</li>`).join('')}
                </ul>
            </div>
        `).join('');

        this.#allUsersLikesList.innerHTML = html;
    }
}
