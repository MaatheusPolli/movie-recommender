// Executa uma ação por vez: Reset ou novo treino esperam o treino em andamento terminar
export function createQueue(onError) {
    let last = Promise.resolve();
    return (task) => (last = last.then(task).catch(onError));
}
