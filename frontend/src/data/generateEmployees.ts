import { Employee } from '../types/intranet';

const FIRST_NAMES = [
  'Ana', 'Carlos', 'Bruno', 'Patrícia', 'Diego', 'Aline', 'Marcos', 'Larissa', 'Felipe', 'Vanessa',
  'Eduardo', 'Bianca', 'Gustavo', 'Renata', 'Rodrigo', 'Isabela', 'Henrique', 'Tatiana', 'André', 'Natália',
  'Vitor', 'Carolina', 'Leonardo', 'Letícia', 'Matheus', 'Sabrina', 'João', 'Priscila', 'Pedro', 'Jéssica',
  'Danilo', 'Monique', 'Caio', 'Daniela', 'Fábio', 'Amanda', 'Marcelo', 'Fernanda', 'Alexandre', 'Simone',
  'Igor', 'Débora', 'Wellington', 'Raquel', 'Everton', 'Cláudia', 'Ruan', 'Thais', 'Samuel', 'Luana',
  'Guilherme', 'Elaine', 'Leandro', 'Flávia', 'Paulo', 'Michele', 'Sérgio', 'Cíntia', 'Anderson', 'Kátia',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes',
  'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa',
  'Rocha', 'Dias', 'Nascimento', 'Andrade', 'Moreira', 'Nunes', 'Marques', 'Machado', 'Mendes', 'Freitas',
  'Cardoso', 'Ramos', 'Gonçalves', 'Santana', 'Teixeira', 'Araújo', 'Melo', 'Cavalcante', 'Tavares', 'Bezerra',
];

const ROLE_BY_DEPT: Record<string, { role: string; sector: string }[]> = {
  'Operações e Lojas': [
    { role: 'Consultor de Vendas', sector: 'Showroom Novos' },
    { role: 'Consultor de Seminovos', sector: 'Showroom Seminovos' },
    { role: 'Recepcionista de Showroom', sector: 'Atendimento' },
    { role: 'Assistente de Faturamento', sector: 'Backoffice Loja' },
    { role: 'Avaliador de Veículos', sector: 'Captação' },
    { role: 'Entregador Técnico', sector: 'Entrega Técnica' },
  ],
  'Pós-Venda e Oficina': [
    { role: 'Técnico Automotivo', sector: 'Oficina Mecânica' },
    { role: 'Consultor Técnico', sector: 'Recepção de Oficina' },
    { role: 'Mecânico Especialista', sector: 'Diagnóstico' },
    { role: 'Auxiliar de Peças', sector: 'Estoque de Peças' },
    { role: 'Instalador de Acessórios', sector: 'Estética e Acessórios' },
    { role: 'Garantista', sector: 'Garantia de Fábrica' },
  ],
  'Comercial': [
    { role: 'Executivo de Vendas Diretas', sector: 'Frotistas e PCD' },
    { role: 'Analista de CRM', sector: 'Pré-Vendas Digital' },
    { role: 'Especialista BDC', sector: 'Leads e Atendimento' },
    { role: 'Consultor F&I', sector: 'Financiamento e Seguros' },
  ],
  'Consórcios e Assinaturas': [
    { role: 'Consultor de Consórcios', sector: 'Captação de Cotas' },
    { role: 'Especialista de Assinaturas', sector: 'Mobilidade JRCA' },
    { role: 'Analista de Pós-Vendas Consórcio', sector: 'Contemplação' },
  ],
  'Financeiro': [
    { role: 'Analista Contábil', sector: 'Contabilidade' },
    { role: 'Assistente de Caixa', sector: 'Tesouraria' },
    { role: 'Analista de Contas a Pagar', sector: 'Financeiro' },
    { role: 'Analista Fiscal', sector: 'Tributário' },
  ],
  'Logística': [
    { role: 'Assistente de Pátio', sector: 'Logística de Veículos' },
    { role: 'Conferente de Expedição', sector: 'Expedição de Peças' },
    { role: 'Motorista de Traslado', sector: 'Transferência entre Lojas' },
  ],
  'Gente e Cultura': [
    { role: 'Assistente de DP', sector: 'Folha e Ponto' },
    { role: 'Analista de Recrutamento', sector: 'Atração e Seleção' },
    { role: 'Analista de Benefícios', sector: 'Benefícios' },
  ],
  'Tecnologia': [
    { role: 'Analista de Suporte TI', sector: 'Service Desk' },
    { role: 'Desenvolvedor Full-Stack', sector: 'Sistemas Internos' },
    { role: 'Analista de Infraestrutura', sector: 'Redes e Segurança' },
  ],
  'Comunicação Interna': [
    { role: 'Social Media Interno', sector: 'Marca e Endomarketing' },
    { role: 'Analista de Eventos', sector: 'Eventos e Campanhas' },
  ],
};

const AVATAR_TONES = [
  'bg-slate-900 text-white',
  'bg-blue-700 text-white',
  'bg-blue-900 text-white',
  'bg-red-700 text-white',
  'bg-slate-700 text-white',
  'bg-sky-700 text-white',
  'bg-indigo-800 text-white',
];

const SHIFTS: Employee['shift'][] = ['Comercial', 'Manhã', 'Tarde', 'Noite'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function getDddForUnit(unit: string): string {
  if (unit.includes('(PB)')) return '83';
  if (unit.includes('(RN)')) return '84';
  if (unit.includes('(PE)')) return '87';
  if (unit.includes('(AM)')) return '92';
  return '82';
}

function normalizeEmailPart(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

export function generateAdditionalEmployees(
  units: string[],
  departments: string[],
  existingCount: number,
  targetTotal = 600
): Employee[] {
  const usableDepts = departments.filter((d) => ROLE_BY_DEPT[d]);
  const managers = ['emp-1', 'emp-2', 'emp-4', 'emp-5', 'emp-9'];
  const needed = Math.max(0, targetTotal - existingCount);
  const generated: Employee[] = [];

  for (let i = 0; i < needed; i++) {
    const idx = i + 1;
    const first = FIRST_NAMES[(i * 7 + 3) % FIRST_NAMES.length];
    const last1 = LAST_NAMES[(i * 11 + 5) % LAST_NAMES.length];
    const last2 = LAST_NAMES[(i * 13 + 17) % LAST_NAMES.length];
    const fullName = i % 3 === 0 ? `${first} ${last1} ${last2}` : `${first} ${last1}`;

    // Weighted unit distribution (main stores slightly more headcount)
    const unit = units[(i * 5 + (i % 7 === 0 ? 0 : i % 3)) % units.length];

    // Realistic department distribution (more store ops & workshop staff)
    const deptBucket = i % 20;
    let dept = 'Operações e Lojas';
    if (deptBucket < 7) dept = 'Operações e Lojas';
    else if (deptBucket < 12) dept = 'Pós-Venda e Oficina';
    else if (deptBucket < 14) dept = 'Comercial';
    else if (deptBucket === 14) dept = 'Consórcios e Assinaturas';
    else if (deptBucket === 15) dept = 'Financeiro';
    else if (deptBucket === 16) dept = 'Logística';
    else dept = usableDepts[i % usableDepts.length] || 'Operações e Lojas';

    const roleOptions = ROLE_BY_DEPT[dept] || ROLE_BY_DEPT['Operações e Lojas'];
    const { role, sector } = roleOptions[i % roleOptions.length];

    const shift = dept === 'Operações e Lojas' || dept === 'Pós-Venda e Oficina'
      ? SHIFTS[(i * 3) % SHIFTS.length]
      : 'Comercial';

    const ddd = getDddForUnit(unit);
    const phoneMid = String(8100 + ((i * 73) % 1800)).padStart(4, '0');
    const phoneEnd = String(1000 + ((i * 137) % 8999)).padStart(4, '0');

    const bMonthIdx = (i * 3 + 1) % 12;
    const bDay = String(1 + ((i * 5) % 28)).padStart(2, '0');
    const birthday = `${String(bMonthIdx + 1).padStart(2, '0')}-${bDay}`;
    const birthdayLabel = `${bDay} de ${MONTHS[bMonthIdx]}`;

    const hireYear = 2018 + (i % 9);
    const hireMonth = String(1 + ((i * 2) % 12)).padStart(2, '0');
    const hireDay = String(1 + ((i * 3) % 27)).padStart(2, '0');
    const hireDate = `${hireYear}-${hireMonth}-${hireDay}`;
    const years = Math.max(0, 2026 - hireYear);
    const tenureLabel =
      years === 0
        ? `${Math.max(1, 12 - Number(hireMonth))} meses`
        : years === 1
        ? '1 ano'
        : `${years} anos`;

    const isActive = i % 37 !== 0; // ~97% ativos, ~3% inativos para demonstração realista
    const emailSlug = `${normalizeEmailPart(first)}.${normalizeEmailPart(last1)}${idx}`;

    const hasVacation = i % 16 === 4; // ~6% com férias programadas para Jan–Mar/2027
    const vacDay = String(3 + ((i * 7) % 24)).padStart(2, '0');
    const vacMonth = ['01', '02', '03'][(i * 5) % 3];
    const vacDays = [10, 15, 20, 30][i % 4];
    const nextVacation = hasVacation
      ? `${vacDay}/${vacMonth}/2027 — ${vacDays} dias`
      : undefined;
    const vacationStart = hasVacation ? `2027-${vacMonth}-${vacDay}` : undefined;
    const vacationEnd = hasVacation
      ? (() => {
          const d = new Date(`2027-${vacMonth}-${vacDay}T00:00:00`);
          d.setDate(d.getDate() + vacDays - 1);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        })()
      : undefined;

    generated.push({
      id: `emp-gen-${idx}`,
      name: fullName,
      role,
      accessRole: 'colaborador',
      unit,
      department: dept,
      sector,
      shift,
      email: `${emailSlug}@grupojrca.com.br`,
      extension: String(2000 + (idx % 6999)),
      phone: `(${ddd}) 9${phoneMid}-${phoneEnd}`,
      managerId: managers[i % managers.length],
      hireDate,
      tenureLabel,
      birthday,
      birthdayLabel,
      bio: `Atuando em ${sector} na unidade ${unit}, contribuindo diariamente para a excelência no atendimento aos clientes do Grupo JRCA.`,
      initials: `${first[0]}${last1[0]}`.toUpperCase(),
      avatarTone: AVATAR_TONES[i % AVATAR_TONES.length],
      active: isActive,
      nextVacation,
      vacationStart,
      vacationEnd,
      achievements: [],
    });
  }

  return generated;
}
