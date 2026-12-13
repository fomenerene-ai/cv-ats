import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { MODELES, type IdModele } from './modeles';

export type CodeErreurIa =
  | 'sansCle'
  | 'horsLigne'
  | 'cle'
  | 'credit'
  | 'quota'
  | 'surcharge'
  | 'reseau'
  | 'refus'
  | 'tronque'
  | 'format'
  | 'inconnu';

/** Erreur IA présentable : un code traduit dans l'interface, jamais le message brut de l'API. */
export class ErreurIa extends Error {
  readonly code: CodeErreurIa;
  constructor(code: CodeErreurIa, message: string = code) {
    super(message);
    this.code = code;
    this.name = 'ErreurIa';
  }
}

export interface Consommation {
  modele: IdModele;
  entree: number;
  sortie: number;
}

/**
 * Client du navigateur. dangerouslyAllowBrowser ajoute l'en-tête
 * anthropic-dangerous-direct-browser-access : la clé reste sur l'appareil et part
 * seulement vers api.anthropic.com, à la demande de l'utilisateur.
 */
export function creerClient(cle: string): Anthropic {
  return new Anthropic({ apiKey: cle, dangerouslyAllowBrowser: true, maxRetries: 2 });
}

export function traduireErreur(e: unknown): ErreurIa {
  if (e instanceof ErreurIa) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
    return new ErreurIa('cle');
  if (e instanceof Anthropic.PaymentRequiredError) return new ErreurIa('credit');
  if (e instanceof Anthropic.RateLimitError) return new ErreurIa('quota');
  if (e instanceof Anthropic.InternalServerError) return new ErreurIa('surcharge');
  if (e instanceof Anthropic.APIConnectionError) return new ErreurIa('reseau');
  if (e instanceof Anthropic.BadRequestError) {
    // Crédit épuisé : renvoyé en 400 par l'API.
    if (/credit/i.test(e.message)) return new ErreurIa('credit');
    return new ErreurIa('inconnu', e.message);
  }
  if (e instanceof Anthropic.APIError) return new ErreurIa('inconnu', e.message);
  // Erreur de lecture de la réponse structurée (JSON invalide).
  if (e instanceof Anthropic.AnthropicError) return new ErreurIa('format', e.message);
  return new ErreurIa('inconnu', e instanceof Error ? e.message : String(e));
}

/** Vérifie la clé sans consommer de tokens : lecture de la fiche du modèle. */
export async function testerConnexion(cle: string, modele: IdModele): Promise<void> {
  try {
    await creerClient(cle).models.retrieve(modele);
  } catch (e) {
    throw traduireErreur(e);
  }
}

export interface Demande<S extends z.ZodType> {
  cle: string;
  modele: IdModele;
  effort: 'low' | 'medium' | 'high';
  systeme: string;
  message: string;
  schema: S;
  signal?: AbortSignal;
}

/**
 * Un appel, une réponse JSON validée par Zod. Sur Opus et Sonnet 5.5, un refus du modèle
 * est repris par le modèle de repli choisi par l'API (fallbacks « default »).
 */
export async function demanderJson<S extends z.ZodType>(
  d: Demande<S>,
): Promise<{ resultat: z.infer<S>; conso: Consommation }> {
  const client = creerClient(d.cle);
  const repli = MODELES[d.modele].repli;
  try {
    const r = await client.beta.messages.parse(
      {
        model: d.modele,
        max_tokens: 16000,
        system: d.systeme,
        messages: [{ role: 'user', content: d.message }],
        output_config: { effort: d.effort, format: betaZodOutputFormat(d.schema) },
        ...(repli
          ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
          : {}),
      },
      { signal: d.signal },
    );
    const conso: Consommation = {
      modele: d.modele,
      entree:
        r.usage.input_tokens +
        (r.usage.cache_read_input_tokens ?? 0) +
        (r.usage.cache_creation_input_tokens ?? 0),
      sortie: r.usage.output_tokens,
    };
    if (r.stop_reason === 'refusal') throw new ErreurIa('refus');
    if (r.stop_reason === 'max_tokens') throw new ErreurIa('tronque');
    const brut: unknown = r.parsed_output;
    const valide = d.schema.safeParse(brut);
    if (!valide.success) throw new ErreurIa('format', valide.error.message);
    return { resultat: valide.data as z.infer<S>, conso };
  } catch (e) {
    throw traduireErreur(e);
  }
}

export interface MessageChat {
  role: 'user' | 'assistant';
  content: string;
}

/** Conversation en flux : le texte arrive morceau par morceau via `surTexte`. */
export async function discuter(d: {
  cle: string;
  modele: IdModele;
  effort: 'low' | 'medium' | 'high';
  systeme: string;
  messages: MessageChat[];
  surTexte: (morceau: string) => void;
  signal?: AbortSignal;
}): Promise<{ texte: string; conso: Consommation }> {
  const client = creerClient(d.cle);
  const repli = MODELES[d.modele].repli;
  try {
    const flux = client.beta.messages.stream(
      {
        model: d.modele,
        max_tokens: 8000,
        system: d.systeme,
        messages: d.messages,
        output_config: { effort: d.effort },
        ...(repli
          ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
          : {}),
      },
      { signal: d.signal },
    );
    flux.on('text', (t) => d.surTexte(t));
    const r = await flux.finalMessage();
    if (r.stop_reason === 'refusal') throw new ErreurIa('refus');
    const texte = r.content
      .map((b) => (b.type === 'text' ? b.text : ''))
      .join('')
      .trim();
    return {
      texte,
      conso: {
        modele: d.modele,
        entree:
          r.usage.input_tokens +
          (r.usage.cache_read_input_tokens ?? 0) +
          (r.usage.cache_creation_input_tokens ?? 0),
        sortie: r.usage.output_tokens,
      },
    };
  } catch (e) {
    throw traduireErreur(e);
  }
}
