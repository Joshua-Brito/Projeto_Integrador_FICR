import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { registerSchema } from "@/lib/validations/auth";
import {
  getClientIp,
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";

/**
 * POST /api/auth/register
 * Cadastra uma nova conta (Voluntário ou ONG) no Supabase Auth, registra
 * o aceite LGPD (data/hora + IP) e cria o perfil correspondente no PostgreSQL.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const input = registerSchema.parse(body);

    const aceiteLgpdIp = getClientIp(request);
    const aceiteLgpdEm = new Date().toISOString();

    const supabase = await createClient();
    const supabaseAdmin = createAdminClient();

    // Verifica antecipadamente unicidade de CPF/CNPJ antes de criar usuário no Auth
    if (input.tipo === "voluntario") {
      const { data: existingCpf } = await supabaseAdmin
        .from("voluntario")
        .select("id_voluntario")
        .eq("cpf", input.cpf)
        .maybeSingle();

      if (existingCpf) {
        throw new HttpError(409, "Já existe um voluntário cadastrado com este CPF.");
      }
    } else {
      const { data: existingCnpj } = await supabaseAdmin
        .from("ong")
        .select("id_ong")
        .eq("cnpj", input.cnpj)
        .maybeSingle();

      if (existingCnpj) {
        throw new HttpError(409, "Já existe uma ONG cadastrada com este CNPJ.");
      }
    }

    // 1. Cria credencial segura no Supabase Auth
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          role: input.tipo,
          nome: input.nome,
        },
      },
    });

    if (signUpError) {
      const isDuplicateEmail = signUpError.message
        .toLowerCase()
        .includes("already registered");
      throw new HttpError(
        isDuplicateEmail ? 409 : 400,
        isDuplicateEmail
          ? "Já existe uma conta cadastrada com este e-mail."
          : signUpError.message
      );
    }

    const authUser = signUpData.user;
    if (!authUser || (authUser.identities && authUser.identities.length === 0)) {
      throw new HttpError(409, "Já existe uma conta cadastrada com este e-mail.");
    }

    // 2. Insere o perfil na tabela correspondente com registro LGPD
    if (input.tipo === "voluntario") {
      const { data: voluntario, error: insertError } = await supabaseAdmin
        .from("voluntario")
        .insert({
          user_id: authUser.id,
          cpf: input.cpf,
          nome: input.nome,
          email: input.email,
          telefone: input.telefone ?? null,
          data_nascimento: input.data_nascimento,
          endereco: input.endereco ?? null,
          aceite_lgpd_em: aceiteLgpdEm,
          aceite_lgpd_ip: aceiteLgpdIp,
        })
        .select("*")
        .single();

      if (insertError) {
        // Rollback no Supabase Auth para não deixar usuário órfão sem perfil
        await supabaseAdmin.auth.admin.deleteUser(authUser.id);
        throw insertError;
      }

      return jsonOk(
        {
          message: "Cadastro de voluntário realizado com sucesso.",
          role: "voluntario",
          requiresEmailConfirmation: !signUpData.session,
          perfil: voluntario,
        },
        201
      );
    }

    const { data: ong, error: insertError } = await supabaseAdmin
      .from("ong")
      .insert({
        user_id: authUser.id,
        cnpj: input.cnpj,
        nome: input.nome,
        email: input.email,
        telefone: input.telefone ?? null,
        endereco: input.endereco ?? null,
        descricao: input.descricao ?? null,
        aceite_lgpd_em: aceiteLgpdEm,
        aceite_lgpd_ip: aceiteLgpdIp,
      })
      .select("*")
      .single();

    if (insertError) {
      await supabaseAdmin.auth.admin.deleteUser(authUser.id);
      throw insertError;
    }

    return jsonOk(
      {
        message: "Cadastro de ONG realizado com sucesso.",
        role: "ong",
        requiresEmailConfirmation: !signUpData.session,
        perfil: ong,
      },
      201
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
