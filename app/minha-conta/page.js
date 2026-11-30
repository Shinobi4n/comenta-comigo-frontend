
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUserStore } from '@/store/userStore';

export default function MinhaContaPage() {
    const router = useRouter();
    const queryClient = useQueryClient();

    const usuario = useUserStore((state) => state.usuario);
    const token = useUserStore((state) => state.token);
    const login = useUserStore((state) => state.login);
    const logout = useUserStore((state) => state.logout);

    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [bio, setBio] = useState('');
    const [fotoUrl, setFotoUrl] = useState('');
    const [mensagem, setMensagem] = useState('');
    const [erro, setErro] = useState('');


    const { data: dadosUsuario, isLoading: carregandoUsuario } = useQuery({
        queryKey: ['usuario', usuario?.id],
        queryFn: async () => {
            const resposta = await api.get(`/usuarios/${usuario.id}`);
            return resposta.data;
        },
        enabled: !!usuario?.id,
    });


    const { data: perfil, isLoading: carregandoPerfil } = useQuery({
        queryKey: ['perfil', usuario?.id],
        queryFn: async () => {
            try {
                const resposta = await api.get(`/perfis/usuario/${usuario.id}`);
                return resposta.data;
            } catch (error) {
                if (error.response?.status === 404) return null;
                throw error;
            }
        },
        enabled: !!usuario?.id,
    });

    useEffect(() => {
        if (dadosUsuario) {
            setNome(dadosUsuario.nome || '');
            setEmail(dadosUsuario.email || '');
        }
    }, [dadosUsuario]);

    useEffect(() => {
        if (perfil) {
            setBio(perfil.bio || '');
            setFotoUrl(perfil.fotoUrl || '');
        }
    }, [perfil]);


    const atualizarConta = useMutation({
        mutationFn: async () => {
            const resposta = await api.put(`/usuarios/${usuario.id}`, {
                nome,
                email,

            });

            return resposta.data;
        },
        onSuccess: (dadosAtualizados) => {
            login({ ...dadosAtualizados, token });
            setErro('');
            setMensagem('Dados da conta atualizados com sucesso!');
            queryClient.invalidateQueries({ queryKey: ['usuario', usuario.id] });
        },
        onError: (error) => {
            setMensagem('');
            setErro(
                error.response?.data?.message ||
                'Não foi possível atualizar sua conta.'
            );
        },
    });


    const salvarPerfil = useMutation({
        mutationFn: async () => {
            const dados = { bio, fotoUrl };

            if (perfil?.id) {
                return api.put(`/perfis/${perfil.id}`, dados);
            }

            return api.post('/perfis', {
                ...dados,
                usuario: { id: usuario.id },
            });
        },
        onSuccess: () => {
            setErro('');
            setMensagem('Perfil salvo com sucesso!');
            queryClient.invalidateQueries({ queryKey: ['perfil', usuario.id] });
        },
        onError: (error) => {
            setMensagem('');
            setErro(
                error.response?.data?.message ||
                'Não foi possível salvar seu perfil.'
            );
        },
    });


    const excluirConta = useMutation({
        mutationFn: () => api.delete(`/usuarios/${usuario.id}`),
        onSuccess: () => {
            logout();
            queryClient.clear();
            router.replace('/');
        },
        onError: () => {
            setErro('Não foi possível excluir sua conta.');
        },
    });

    function handleAtualizarConta(e) {
        e.preventDefault();
        setMensagem('');
        setErro('');
        atualizarConta.mutate();
    }

    function handleSalvarPerfil(e) {
        e.preventDefault();
        setMensagem('');
        setErro('');
        salvarPerfil.mutate();
    }

    function handleExcluirConta() {
        const confirmar = window.confirm(
            'Tem certeza que deseja excluir sua conta? Essa ação não poderá ser desfeita.'
        );

        if (confirmar) {
            excluirConta.mutate();
        }
    }

    if (!usuario?.id) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-12">
                <p>Você precisa entrar na sua conta para acessar esta página.</p>
                <Link href="/login" className="text-purple-600 hover:underline">
                    Fazer login
                </Link>
            </main>
        );
    }

    if (carregandoUsuario || carregandoPerfil) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-12">
                Carregando seus dados...
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
            <h1 className="text-3xl font-bold text-slate-900">Minha Conta</h1>

            {mensagem && (
                <p className="rounded-lg bg-green-50 p-3 text-green-700">
                    {mensagem}
                </p>
            )}

            {erro && (
                <p className="rounded-lg bg-red-50 p-3 text-red-700">
                    {erro}
                </p>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="mb-5 text-xl font-bold">Dados da conta</h2>

                <form onSubmit={handleAtualizarConta} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium">Nome</label>
                        <input
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">E-mail</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={atualizarConta.isPending}
                        className="rounded-lg bg-purple-600 px-5 py-3 font-semibold text-white disabled:opacity-60"
                    >
                        {atualizarConta.isPending ? 'Salvando...' : 'Salvar alterações'}
                    </button>
                </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="mb-5 text-xl font-bold">Meu Perfil</h2>

                <form onSubmit={handleSalvarPerfil} className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium">Biografia</label>
                        <textarea
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            maxLength={500}
                            rows={4}
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            URL da foto
                        </label>
                        <input
                            type="url"
                            value={fotoUrl}
                            onChange={(e) => setFotoUrl(e.target.value)}
                            maxLength={300}
                            placeholder="https://..."
                            className="w-full rounded-lg border p-3"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={salvarPerfil.isPending}
                        className="rounded-lg bg-purple-600 px-5 py-3 font-semibold text-white disabled:opacity-60"
                    >
                        {salvarPerfil.isPending
                            ? 'Salvando...'
                            : perfil?.id
                                ? 'Atualizar perfil'
                                : 'Criar perfil'}
                    </button>
                </form>
            </section>

            <section className="rounded-2xl border border-red-200 bg-white p-6">
                <h2 className="mb-3 text-xl font-bold text-red-700">
                    Excluir conta
                </h2>

                <p className="mb-4 text-sm text-slate-600">
                    A exclusão da conta é permanente e também remove os dados associados
                    pelo backend.
                </p>

                <button
                    type="button"
                    onClick={handleExcluirConta}
                    disabled={excluirConta.isPending}
                    className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white disabled:opacity-60"
                >
                    {excluirConta.isPending ? 'Excluindo...' : 'Excluir minha conta'}
                </button>
            </section>
        </main>
    );
}
