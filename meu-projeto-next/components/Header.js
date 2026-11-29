
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/userStore';
import { fazerLogout } from '@/services/authService';


import styles from './Header.module.css';
console.log('Estilos do Header:', styles);


export default function Header() {
  const router = useRouter();

  const usuario = useUserStore((state) => state.usuario);
  const token = useUserStore((state) => state.token);
  const limparSessao = useUserStore((state) => state.logout);

  async function handleLogout() {
    try {
      if (token) {
        await fazerLogout();
      }
    } catch (error) {
      console.error('Erro ao encerrar sessão no servidor:', error);
    } finally {
      limparSessao();
      router.replace('/login');
    }
  }

  return (
    <header className="cabecalho-transparente grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="nome-navbar"
        >
          Comenta Comigo
        </Link>

        <nav className="flex items-center gap-4 sm:gap-6">
          <Link href="/" className="link-navbar">
            Início
          </Link>

          <Link href="/obras" className="link-navbar">
            Catálogo de Obras
          </Link>

          {usuario ? (
            <>

              <Link href="/minha-conta" className="link-navbar">
                Minha Conta
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="link-navbar"
              >
                Sair
              </button>

              <span className="linknome">
                Olá, {usuario.nome}!
              </span>
            </>
          ) : (
            <>
              <Link href="/login" className="link-navbar">
                Entrar
              </Link>

              <Link href="/cadastro" className="link-navbar">
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
