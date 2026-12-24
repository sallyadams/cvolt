import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import type { Metadata } from "next";

const locales = ["en", "fr"] as const;

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

const META: Record<string, Metadata> = {
  fr: {
    title: "CVolt — Transformez votre CV en entretiens",
    description:
      "Créez un compte gratuit pour un score ATS, un CV et une lettre de motivation adaptés à chaque offre, et une préparation d'entretien avec l'IA.",
  },
  en: {
    title: "CVolt — Turn your CV into interviews",
    description:
      "Create a free account for an ATS score, a CV and cover letter tailored to each job, and AI interview practice.",
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const meta = META[locale] ?? META.fr;
  return {
    ...meta,
    alternates: { languages: { fr: "/fr", en: "/en", "x-default": "/fr" } },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!locales.includes(locale as any)) {
    notFound();
  }

  const messages = await getMessages({ locale });

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}

