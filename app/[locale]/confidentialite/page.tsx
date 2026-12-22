import LegalPage, { Section } from "@/components/LegalPage"

export const metadata = { title: "Politique de confidentialité — cvolt" }

export default async function Confidentialite({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return (
    <LegalPage locale={locale} title="Politique de confidentialité" updated="22 décembre 2026">
      <Section title="Responsable du traitement">
        <p>
          SERVICE FLOW OPERATIONS, EURL (société en cours d&apos;immatriculation), joignable à <a href="mailto:salamat.adams@outlook.fr">salamat.adams@outlook.fr</a>,
          est responsable du traitement de vos données personnelles sur cvolt.
        </p>
      </Section>
      <Section title="Données que nous collectons">
        <ul>
          <li>Compte : nom, adresse e-mail, mot de passe (stocké chiffré).</li>
          <li>Contenus que vous fournissez : CV, offres d&apos;emploi, lettres, réponses d&apos;entretien, messages au coach IA, suivi de candidatures.</li>
          <li>Abonnement : formule et historique de paiement. Les données de carte sont traitées uniquement par Stripe ; nous n&apos;y avons pas accès.</li>
          <li>Données techniques : journaux de connexion et d&apos;erreurs nécessaires au fonctionnement et à la sécurité.</li>
        </ul>
        <p>Évitez de mettre dans votre CV des informations sensibles inutiles (santé, numéro de sécurité sociale, etc.).</p>
      </Section>
      <Section title="Pourquoi et sur quelle base">
        <ul>
          <li>Fournir le service (analyse ATS, adaptation du CV, lettres, préparation d&apos;entretien) : exécution du contrat.</li>
          <li>Gérer votre abonnement et la facturation : exécution du contrat et obligations légales comptables.</li>
          <li>Sécuriser et améliorer le service : intérêt légitime.</li>
          <li>Vous envoyer des informations sur cvolt : votre consentement, retirable à tout moment.</li>
        </ul>
      </Section>
      <Section title="Intelligence artificielle">
        <p>
          Les fonctions d&apos;analyse et de rédaction de cvolt utilisent un modèle d&apos;IA (Claude, d&apos;Anthropic).
          Le texte nécessaire (par exemple votre CV et l&apos;offre visée) lui est transmis pour générer la réponse.
          Selon les conditions commerciales d&apos;Anthropic, les données envoyées via son API ne servent pas, par défaut,
          à entraîner ses modèles. Les résultats sont générés automatiquement et peuvent contenir des erreurs :
          relisez-les avant de les utiliser. Aucune décision vous concernant n&apos;est prise automatiquement par cvolt.
        </p>
      </Section>
      <Section title="Destinataires et sous-traitants">
        <ul>
          <li>Anthropic PBC (États-Unis) — traitement par IA.</li>
          <li>Stripe (Irlande / États-Unis) — paiement.</li>
          <li>Vercel Inc. (États-Unis) — hébergement du site et mesure d&apos;audience facultative.</li>
          <li>Neon (Databricks), région AWS Virginie du Nord (États-Unis) — stockage des comptes et des CV.</li>
          <li>Les employeurs qui publient une offre sur cvolt reçoivent uniquement les candidatures que vous leur envoyez vous-même.</li>
        </ul>
        <p>
          Vos données ne sont jamais vendues. Les transferts hors de l&apos;Union européenne sont encadrés par le
          Data Privacy Framework UE–États-Unis ou par les clauses contractuelles types de la Commission européenne.
        </p>
      </Section>
      <Section title="Durée de conservation">
        <p>
          Vos données sont conservées tant que votre compte est actif. Lorsque vous supprimez votre compte,
          elles sont définitivement effacées dans un délai de 30 jours.
          Les données de facturation sont conservées 10 ans (obligation comptable).
        </p>
      </Section>
      <Section title="Cookies">
        <p>
          cvolt utilise uniquement des cookies strictement nécessaires (maintien de votre connexion et sécurité).
          Ils ne nécessitent pas de consentement. Nous n&apos;utilisons pas de cookies publicitaires.
        </p>
      </Section>
      <Section title={locale === "en" ? "Optional audience measurement" : "Mesure d’audience facultative"}>
        {locale === "en" ? (
          <p>
            With your consent, Vercel Web Analytics measures visits to public CVolt pages to help us improve the service.
            It collects page visits and technical statistics (such as device type, approximate location and referrer), without advertising cookies.
            We exclude private pages, URL query strings, CV contents, and account details. Vercel discards visitor session identifiers after 24 hours.
            Your choice is stored in your browser for up to 180 days. Refusing does not affect access; you can withdraw consent at any time using
            the Audience preferences button on public pages. <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics privacy information</a>.
          </p>
        ) : (
          <p>
            Avec votre consentement, Vercel Web Analytics mesure les visites sur les pages publiques de CVolt afin d&apos;améliorer le service.
            Il recueille la fréquentation et des statistiques techniques (type d&apos;appareil, localisation approximative et provenance), sans cookies publicitaires.
            Les pages privées, paramètres d&apos;URL, contenus des CV et données de compte sont exclus. Vercel supprime les identifiants de session de visite après 24 heures.
            Votre choix est mémorisé dans votre navigateur pendant 180 jours maximum. Le refus ne restreint pas l&apos;accès ; vous pouvez retirer votre consentement à tout moment
            via le bouton Préférences d&apos;audience sur les pages publiques. <a href="https://vercel.com/docs/analytics/privacy-policy">Informations sur la confidentialité de Vercel Web Analytics</a>.
          </p>
        )}
      </Section>
      <Section title="Vos droits">
        <p>
          Vous pouvez accéder à vos données, les rectifier, les supprimer, les récupérer (portabilité), vous opposer
          à certains traitements ou en demander la limitation en écrivant à <a href="mailto:salamat.adams@outlook.fr">salamat.adams@outlook.fr</a>.
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (www.cnil.fr).
        </p>
      </Section>
    </LegalPage>
  )
}
