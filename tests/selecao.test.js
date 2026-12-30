import { describe, expect, it, vi, afterEach } from 'vitest';
import { UserView } from '../public/src/view/UserView.js';
import { MovieController } from '../public/src/controller/MovieController.js';
import { ModelController } from '../public/src/controller/ModelController.js';
import { createQueue } from '../public/src/workers/queue.js';

afterEach(() => vi.unstubAllGlobals());

const fakeEvents = () => {
    const handlers = {};
    return new Proxy({ handlers }, {
        get: (target, prop) => {
            if (prop === 'handlers') return handlers;
            if (prop.startsWith('on')) return (cb) => { handlers[prop.slice(2)] = cb; };
            return (target[prop] ??= vi.fn());
        },
    });
};

function stubSelectDom() {
    const select = {
        value: '', insertAdjacentHTML: vi.fn(),
        set innerHTML(_) { throw new Error('recriar as opções perde a seleção atual'); },
        get innerHTML() { return ''; },
        addEventListener(_, cb) { this.change = cb; },
    };
    const other = { value: '', innerHTML: '' };
    vi.stubGlobal('document', { querySelector: (s) => (s === '#userSelect' ? select : other) });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ text: async () => '' }));
    return select;
}

describe('seleção de usuário', () => {
    it('cadastrar usuário acrescenta a opção sem perder a seleção', () => {
        const select = stubSelectDom();
        new UserView().renderUserOptions([{ id: 3, name: '<b>' }]);
        expect(select.insertAdjacentHTML).toHaveBeenCalledWith('beforeend', '<option value="3">&lt;b&gt;</option>');
    });

    it('voltar para "Select a user" avisa o controller', async () => {
        const select = stubSelectDom();
        const view = new UserView();
        const onSelect = vi.fn();
        view.registerUserSelectCallback(onSelect);
        await vi.waitFor(() => expect(select.change).toBeDefined());
        select.change({ target: { value: '' } });
        expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('sem usuário, os botões Like e Recommend ficam desativados', async () => {
        vi.stubGlobal('document', { querySelector: () => ({}) });
        const events = fakeEvents();
        const movieView = { render: vi.fn(), registerLikeMovieCallback: vi.fn(), onUserSelected: vi.fn() };
        MovieController.init({ movieView, events, movieService: { getMovies: async () => [] } });
        const movieSelect = events.handlers.UserSelected;

        const modelView = {
            registerTrainModelCallback: vi.fn(), registerRunRecommendationCallback: vi.fn(),
            renderTrainingHistory: vi.fn(), enableRecommendButton: vi.fn(), disableRecommendButton: vi.fn(),
        };
        ModelController.init({ modelView, events, trainingHistoryService: { getTrainingHistory: async () => [] } });
        const modelSelect = events.handlers.UserSelected;
        events.handlers.TrainingComplete({});

        await movieSelect(null);
        modelSelect(null);
        expect(movieView.render).toHaveBeenLastCalledWith([], true);
        expect(events.dispatchRecommend).not.toHaveBeenCalled();
        expect(modelView.disableRecommendButton).toHaveBeenCalled();
        expect(modelView.enableRecommendButton).not.toHaveBeenCalled();
    });
});

describe('fila do Worker', () => {
    it('executa uma ação por vez e continua após erro', async () => {
        const log = [];
        const onError = vi.fn();
        const enqueue = createQueue(onError);
        enqueue(async () => { await new Promise(r => setTimeout(r, 10)); log.push('treino'); });
        enqueue(() => { throw new Error('falhou'); });
        await enqueue(() => log.push('reset'));
        expect(log).toEqual(['treino', 'reset']);
        expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'falhou' }));
    });
});
