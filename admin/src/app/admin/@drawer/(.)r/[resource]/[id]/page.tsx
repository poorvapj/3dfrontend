// Opened from inside the panel, a record's form slides in over the screen you were on.
// Opened by its address (or after a refresh), the same form is a page of its own.
import { Drawer } from "@/components/app/drawer";
import ResourceForm from "../../../../r/[resource]/[id]/page";

export default function ResourceDrawer(props: Parameters<typeof ResourceForm>[0]) {
  return <Drawer><ResourceForm {...props} /></Drawer>;
}
