import { describe, expect, it, vi, afterEach } from 'vitest';
import { oneHotArray } from '../public/src/workers/featureUtils.js';
import { View } from '../public/src/view/View.js';
import { UserService } from '../public/src/service/UserService.js';
import { MovieService } from '../public/src/service/MovieService.js';
import { ModelController } from '../public/src/controller/ModelController.js';
import { WorkerController } from '../public/src/controller/WorkerController.js';
import Events from '../public/src/events/events.js';
import { workerEvents } from '../public/src/events/constants.js';

afterEach(() => vi.unstubAllGlobals());

describe('templates', () => {
    const view = new View();

    it('preserva o JSON de filme com apóstrofo dentro de atributo', () => {
        const movie = { name: "Schindler's List" };
        const html = view.replaceTemplate("<b data-movie='{{movie}}'>", { movie: JSON.stringify(movie) });
        const attr = html.match(/data-movie='([^']*)'/)[1];
        const decoded = attr.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
        expect(JSON.parse(decoded)).toEqual(movie);
    });

    it('escapa HTML e não reinterpreta $ nem marcadores vindos dos dados', () => {
        const html = view.replaceTemplate('{{name}}|{{genre}}', { name: '<img onerror=x> $& {{genre}}', genre: 'Drama' });
        expect(html).toBe('&lt;img onerror=x&gt; $&amp; {{genre}}|Drama');
    });
});

describe('cadastro inválido', () => {
    it.each([
        ['usuário', () => new UserService().addUser({})],
        ['filme', () => new MovieService().addMovie({})],
    ])('propaga o erro da API ao cadastrar %s', async (_, call) => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'age inválida' }) }));
        await expect(call()).rejects.toThrow('age inválida');
    });
});

describe('reset do modelo', () => {
    it('o botão Reset pede ao Worker a remoção do modelo e bloqueia a recomendação', async () => {
        const worker = { postMessage: vi.fn() };
        WorkerController.init({ worker, events: Events });
        let reset;
        const modelView = {
            registerTrainModelCallback: vi.fn(), registerRunRecommendationCallback: vi.fn(),
            registerResetModelCallback: (cb) => { reset = cb; },
            renderTrainingHistory: vi.fn(), enableRecommendButton: vi.fn(),
            updateTrainingProgress: vi.fn(), renderEvaluation: vi.fn(), resetModelState: vi.fn(), renderTrainingError: vi.fn(),
        };
        ModelController.init({
            modelView, events: Events, userService: {}, movieService: {},
            trainingHistoryService: { getTrainingHistory: vi.fn().mockResolvedValue([]) },
        });
        worker.onmessage({ data: { type: workerEvents.trainingComplete, training: null } });

        reset();
        expect(worker.postMessage).toHaveBeenCalledWith({ action: workerEvents.resetModel });

        worker.onmessage({ data: { type: workerEvents.modelReset } });
        expect(modelView.resetModelState).toHaveBeenCalledTimes(1);

        worker.postMessage.mockClear();
        Events.dispatchRecommend({ user: {}, movies: [] });
        Events.dispatchUserSelected({ id: 1 });
        expect(worker.postMessage).not.toHaveBeenCalled();
        expect(modelView.enableRecommendButton).not.toHaveBeenCalled();
    });
});

describe('one-hot', () => {
    it('aceita categoria única (MovieLens só tem diretor Unknown) e categoria desconhecida', () => {
        expect(oneHotArray(0, 1, 0.1)).toEqual([0.1]);
        expect(oneHotArray(1, 3, 0.4)).toEqual([0, 0.4, 0]);
        expect(oneHotArray(undefined, 2, 0.4)).toEqual([0, 0]);
    });
});

describe('falha no Worker', () => {
    it('repassa o erro para a interface poder ser liberada', () => {
        const worker = { postMessage: vi.fn() };
        const onError = vi.fn();
        Events.onTrainingError(onError);
        WorkerController.init({ worker, events: Events });
        worker.onmessage({ data: { type: workerEvents.trainingError, message: 'falhou' } });
        expect(onError).toHaveBeenCalledWith({ type: workerEvents.trainingError, message: 'falhou' });
    });
});
