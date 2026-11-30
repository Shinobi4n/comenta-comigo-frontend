
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';

export default function RedefinirSenhaPage() {
    const [token, setToken] = useState('');
    const [novaSenha, setNovaSenha] = useState('');
    const [confirmarSenha, setConfirmarSenha] = useState('');
    const [carregando, setCarregando] = useState(false);
    const [mensagem, setMensagem] = useState('');
    const [erro, setErro] = useState(false);
    const [sucesso, setSucesso] = useState(false);

    useEffect(() => {
        const parametros = new URLSearchParams(window.location.search);
        setToken(parametros.get('token') || '');
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();

        setMensagem('');
        setErro(false);

        if (!token) {
            setErro(true);
            setMensagem('Token inválido ou ausente. Solicite uma nova recuperação.');
            return;
        }

        if (novaSenha !== confirmarSenha) {
            setErro(true);
            setMensagem('As senhas não coincidem.');
            return;
        }

        setCarregando(true);

        try {
            const resposta = await api.post('/auth/redefinir-senha', {
                token,
                novaSenha,
            });

            setMensagem(
                resposta.data?.mensagem ||
                resposta.data?.message ||
                'Senha redefinida com sucesso!'
            );

            setSucesso(true);
            setNovaSenha('');
            setConfirmarSenha('');
        } catch (error) {
            setErro(true);
            setMensagem(
                error.response?.data?.mensagem ||
                error.response?.data?.message ||
                'Não foi possível redefinir a senha. Solicite uma nova recuperação.'
            );
        } finally {
            setCarregando(false);
        }
    }

    return (
        <main className="flex min-h-[80vh] items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                <h1 className="mb-3 text-center text-3xl font-bold text-purple-700">
                    Redefinir senha
                </h1>

                <p className="mb-8 text-center text-sm text-slate-500">
                    Cadastre sua nova senha para acessar sua conta.
                </p>

                {!sucesso && (
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Nova senha
                            </label>

                            <input
                                type="password"
                                value={novaSenha}
                                onChange={(e) => setNovaSenha(e.target.value)}
                                required
                                disabled={carregando}
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Confirmar nova senha
                            </label>

                            <input
                                type="password"
                                value={confirmarSenha}
                                onChange={(e) => setConfirmarSenha(e.target.value)}
                                required
                                disabled={carregando}
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={carregando}
                            className="w-full rounded-lg bg-purple-600 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {carregando ? 'Salvando...' : 'Redefinir senha'}
                        </button>
                    </form>
                )}

                {mensagem && (
                    <p
                        className={`mt-4 text-center text-sm ${erro ? 'text-red-600' : 'text-green-600'
                            }`}
                    >
                        {mensagem}
                    </p>
                )}

                <p className="mt-6 text-center text-sm text-slate-600">
                    <Link
                        href="/login"
                        className="font-semibold text-purple-600 hover:underline"
                    >
                        Voltar para o login
                    </Link>
                </p>
            </div>
        </main>
    );
}
