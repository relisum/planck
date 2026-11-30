/**
 * Разовый импорт сайтов из таблицы «Учёт сайтов» (репозиторий freelance) в раздел /freelance.
 * Идемпотентно: сайты с уже существующим названием пропускаются.
 *
 *   npx tsx scripts/import-freelance-sites.ts <username>
 *   DB_PATH=/path/to/prod.db npx tsx scripts/import-freelance-sites.ts <username>
 */
import 'dotenv/config'
import { initDb, prisma } from '../src/db/client'
import { resolveWorkspace } from '../src/routes/freelance'

const DRAFT = 'https://freelance-eta.vercel.app/clients'
const yandex = (org: string) => `https://yandex.com/maps/org/${org}/`
const gis = (firm: string) => `https://2gis.ru/firm/${firm}`
const prod = (name: string) => `https://${name}.neumangroup.ru`

interface ImportedSite {
  title: string
  city: string
  niche: string
  /** дата «Сделан» */
  date: string
  yandexUrl?: string
  gisUrl?: string
  oldUrl?: string
  draftUrl?: string
  prodUrl?: string
  brief?: string
  refused?: boolean
}

// Новые — сверху, как в таблице
const SITES: ImportedSite[] = [
  { title: 'ANGEL', city: 'Реутов', niche: 'Салон красоты', date: '2026-11-28', yandexUrl: yandex('1364288046'), gisUrl: gis('4504127915749726'), oldUrl: 'https://angelsalon.pro', draftUrl: `${DRAFT}/angel/`, prodUrl: prod('angel-salon') },
  { title: 'МонтажСтройСервис', city: 'Улан-Удэ', niche: 'Стройка', date: '2026-11-28', yandexUrl: yandex('67790642660'), gisUrl: gis('70000001028302908'), oldUrl: 'https://msservis.org', draftUrl: `${DRAFT}/msservis/`, prodUrl: prod('msservis'), brief: 'Прототип структуры — сайт застройщика «Самолет».' },
  { title: 'Муар Клиника', city: 'Ставрополь', niche: 'Медцентр', date: '2026-11-27', yandexUrl: yandex('227267013916'), oldUrl: 'https://muare-clinique.ru', draftUrl: `${DRAFT}/muar/`, prodUrl: prod('muar-clinique') },
  { title: 'Mont Blank', city: 'Липецк', niche: 'Стоматология', date: '2026-11-27', yandexUrl: yandex('144744220217'), oldUrl: 'https://mont-blank.clients.site', draftUrl: `${DRAFT}/mont-blank/`, prodUrl: prod('mont-blank'), brief: '«Контент с ВК, похоже на Smile Magic, но меньше элементов из Нейман».' },
  { title: 'Smile Magic', city: 'Тула', niche: 'Стоматология', date: '2026-11-27', yandexUrl: yandex('29729835389'), oldUrl: 'https://smilemagic.ru', draftUrl: `${DRAFT}/smile-magic/`, prodUrl: prod('smile-magic'), brief: '«Стиль должен быть похож на стоматологию».' },
  { title: 'BEAUTY2GO', city: 'Ижевск', niche: 'Салон красоты', date: '2026-11-19', yandexUrl: yandex('234812822571'), oldUrl: 'https://beauty-to-go-pushkinskaja-ulitsa.clients.site', draftUrl: `${DRAFT}/beauty2go/`, prodUrl: prod('beauty2go'), brief: '«Контент и стиль взять из их ВК».' },
  { title: 'Клиника доктора Уфимцевой', city: 'Самара', niche: 'Косметология', date: '2026-11-18', yandexUrl: yandex('7329358097'), oldUrl: 'https://ufimtseva-clinic.ru', draftUrl: `${DRAFT}/ufimtseva/`, prodUrl: prod('ufimtseva-clinic') },
  { title: 'Галерея красоты', city: 'Омск', niche: 'Салон красоты', date: '2026-11-18', yandexUrl: yandex('57507462201'), gisUrl: gis('70000001029510757'), oldUrl: 'https://галереякрасоты55.рф', draftUrl: `${DRAFT}/galereya/`, prodUrl: prod('galereya-krasoty') },
  { title: 'Нежно так', city: 'Кемерово', niche: 'Салон красоты', date: '2026-11-16', yandexUrl: yandex('92649846291'), gisUrl: gis('70000001103151137'), oldUrl: 'https://nezhnotak.tilda.ws', refused: true },
  { title: 'TENET', city: 'Н. Новгород, Воронеж', niche: 'Салон красоты', date: '2026-11-14', yandexUrl: yandex('13683773762'), oldUrl: 'https://www.mytenet.ru', draftUrl: `${DRAFT}/tenet/`, prodUrl: prod('tenet-studio') },
  { title: 'NATURA', city: 'Уфа', niche: 'Косметология', date: '2026-11-14', yandexUrl: yandex('140828363670'), draftUrl: `${DRAFT}/natura/`, prodUrl: prod('natura-ufa') },
  { title: 'Top Laser Pro', city: 'Челябинск', niche: 'Лазерная эпиляция', date: '2026-11-13', yandexUrl: yandex('36954015578'), oldUrl: 'https://эпиляция74.рф', draftUrl: `${DRAFT}/top-laser/`, prodUrl: prod('toplaserpro') },
]

async function main() {
  const username = process.argv[2]
  if (!username) throw new Error('Usage: npx tsx scripts/import-freelance-sites.ts <username>')

  await initDb()
  const user = await prisma.user.findUnique({ where: { username } })
  if (!user) throw new Error(`User "${username}" not found`)

  const workspace = await resolveWorkspace(user.id)
  const existing = await prisma.site.findMany({
    where: { boardId: workspace.id, deletedAt: null },
    select: { title: true, order: true },
  })
  const titles = new Set(existing.map(site => site.title))
  // Импортированные встают после уже добавленных вручную
  let order = Math.max(0, ...existing.map(site => site.order))

  let created = 0
  for (const { date, refused, ...site } of SITES) {
    if (titles.has(site.title)) continue
    order += 1000
    const createdAt = new Date(`${date}T12:00:00+03:00`)

    await prisma.site.create({
      data: {
        ...site,
        boardId: workspace.id,
        stage: 'show',
        status: refused ? 'refused' : 'active',
        closedAt: refused ? createdAt : null,
        order,
        createdAt,
      },
    })
    created++
  }

  console.log(`Imported ${created} of ${SITES.length} sites into workspace ${workspace.id} (${username})`)
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
