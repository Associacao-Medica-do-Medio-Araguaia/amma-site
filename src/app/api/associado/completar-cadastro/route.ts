import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentMember } from "@/lib/memberAuth";
import { BRAZIL_UF_CODES } from "@/lib/crm";

export async function POST(request: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    crm?: string;
    crmUf?: string;
    phone?: string;
  };
  const phone = body.phone?.trim();
  if (!phone) {
    return NextResponse.json({ error: "Informe o telefone." }, { status: 400 });
  }

  // CRM é opcional e apenas informativo: texto livre, sem consulta nem verificação.
  const crm = body.crm?.trim() || null;
  const crmUf = body.crmUf?.trim().toUpperCase() || null;

  if (crmUf && !(BRAZIL_UF_CODES as readonly string[]).includes(crmUf)) {
    return NextResponse.json({ error: "Informe uma UF válida." }, { status: 400 });
  }

  if (crm && crmUf) {
    const existing = await prisma.member.findUnique({ where: { crm_crmUf: { crm, crmUf } } });
    if (existing && existing.id !== member.id) {
      return NextResponse.json({ error: "Já existe uma conta com esse CRM." }, { status: 409 });
    }
  }

  const updated = await prisma.member.update({
    where: { id: member.id },
    data: { crm, crmUf, phone },
  });

  return NextResponse.json({ member: { id: updated.id, name: updated.name } });
}
