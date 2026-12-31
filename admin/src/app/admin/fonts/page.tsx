import { PageHeader } from "@/components/ui";
import { FontPicker } from "@/components/app/font-picker";
import { getLayout } from "@nws/shared/lib/server-api";
import { requireUser } from "@nws/shared/lib/server-api";
import { designSchema } from "@nws/shared/builder";

export default async function Fonts() {
  await requireUser("design.edit");
  const { design } = await getLayout();
  return (
    <>
      <PageHeader title="Website fonts" description="Choose the lettering for headings and for ordinary text. It changes every page of the website." />
      <FontPicker design={designSchema.parse(design ?? {})} />
    </>
  );
}
