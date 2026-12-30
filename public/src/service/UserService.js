export class UserService {
    async getUsers() {
        const response = await fetch('/api/users');
        return await response.json();
    }

    async getDefaultUsers() {
        return this.getUsers();
    }

    async getUserById(userId) {
        const users = await this.getUsers();
        return users.find(user => user.id === userId);
    }

    async addUser(user) {
        const response = await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(user)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Falha ao cadastrar usuário');
        return data;
    }

    async addLike(userId, movieId) {
        await fetch('/api/likes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, movie_id: movieId })
        });
    }

    async removeLike(userId, movieId) {
        await fetch('/api/likes', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId, movie_id: movieId })
        });
    }
}
