import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Extrai a extensão de um nome de arquivo.
 * @param filename O nome completo do arquivo.
 * @returns A extensão do arquivo (ex: 'pdf', 'xlsx') ou uma string vazia.
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length > 1) {
    return parts.pop()?.toLowerCase() || '';
  }
  return '';
}

/**
 * Formata o nome do cargo (Position) para exibição, convertendo para minúsculas e capitalizando a primeira letra.
 * @param position O nome do cargo em caixa alta (ex: 'DIRETOR').
 * @returns O nome do cargo formatado (ex: 'Diretor').
 */
export function formatPosition(position: string): string {
  if (!position) return '';
  const lower = position.toLowerCase().replace(/_/g, ' ');
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}