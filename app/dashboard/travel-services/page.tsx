"use client";

import {
  useContactPersons,
  usePutTravelServiceContacts,
  useTravelServices,
} from "@/api/travel";
import MyModal from "@/components/dashboard/Modal";
import AddService from "@/components/travel/AddService";
import EditService from "@/components/travel/EditService";
import { ActionDropdown, Badge, Button, Input } from "@/components/ui";
import FilterDrawer from "@/components/ui/filter_drawer";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useCanManage, useCanUpdate } from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import type { TravelService, TravelServiceType } from "@/types/travel";
import { TRAVEL_SERVICE_TYPES } from "@/types/travel";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RiAddFill, RiFilterLine } from "react-icons/ri";

type TravelServiceFilters = {
  type?: TravelServiceType;
  isActive?: "true" | "false";
};

const defaultFilters: TravelServiceFilters = {
  type: undefined,
  isActive: undefined,
};

const countActive = (f: TravelServiceFilters) =>
  Object.values(f).filter(Boolean).length;

export default function TravelServicesCatalogPage() {
  const { toast } = useToast();

  // Filters
  const {
    applied,
    draft,
    open,
    openDrawer,
    closeDrawer,
    apply,
    reset,
    handleChange,
  } = useDraftFilters(defaultFilters);

  const listParams = useMemo(
    () => ({
      ...(applied.type ? { type: applied.type } : {}),
      ...(applied.isActive ? { isActive: applied.isActive === "true" } : {}),
    }),
    [applied],
  );

  const { data: services, isPending } = useTravelServices(listParams);
  const { data: allContacts } = useContactPersons();
  const putContactsMut = usePutTravelServiceContacts();

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<TravelService | null>(null);

  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactService, setContactService] = useState<TravelService | null>(
    null,
  );
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);

  const openContacts = (s: TravelService) => {
    setContactService(s);
    setSelectedContactIds(
      (s.contactPersons ?? []).map((c) => c.id).filter(Boolean),
    );
    setContactsOpen(true);
  };

  const handleSaveContacts = async () => {
    if (!contactService) return;
    try {
      await putContactsMut.mutateAsync({
        serviceId: contactService.id,
        contactPersonIds: selectedContactIds,
      });
      toast({ title: "Contacts updated", description: "", variant: "success" });
      setContactsOpen(false);
      setContactService(null);
    } catch {
      toast({
        title: "Failed to update contacts",
        description: "",
        variant: "danger",
      });
    }
  };

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Permissions
  const canUpdate = useCanUpdate("travel");
  const canManage = useCanManage("travel");

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Travel catalog</h2>
          
        </div>
        <Button primary onClick={() => setAddOpen(true)} className="gap-1">
          <RiAddFill />
          Add service
        </Button>
      </div>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      <Table aria-label="Travel services">
        <TableHeader>
          <TableRow>
            <TableColumn>Name</TableColumn>
            <TableColumn>Type</TableColumn>
            <TableColumn>Price</TableColumn>
            <TableColumn>Active</TableColumn>
            <TableColumn>Contacts</TableColumn>
            <TableColumn></TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isPending}>
          {(services ?? []).map((s) => (
            <TableRow key={s.id} className="bg-(--card)">
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell>
                <Badge variant="secondary" className="lowercase">
                  {s.type}
                </Badge>
              </TableCell>
              <TableCell>
                {s.price} {s.currency}
              </TableCell>
              <TableCell>
                {s.isActive ? (
                  <Badge variant="success">Active</Badge>
                ) : (
                  <Badge variant="warning">Off</Badge>
                )}
              </TableCell>
              <TableCell>{s.contactPersons?.length ?? 0}</TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    ...(canUpdate
                      ? [{ label: "Edit", onClick: () => setEditing(s) }]
                      : []),
                    ...(canManage
                      ? [
                          {
                            label: "Assign contacts",
                            onClick: () => openContacts(s),
                          },
                        ]
                      : []),
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={apply}
        onReset={reset}
        activeCount={countActive(draft)}
      >
        <Input
          element="select"
          value={draft.type ?? ""}
          name="type"
          handler={handleChange}
          tag="Type"
          placeholder="All Types"
          selectOptions={TRAVEL_SERVICE_TYPES.map((t) => ({
            label: t,
            value: t,
          }))}
        />
        <Input
          element="select"
          value={draft.isActive ?? ""}
          name="isActive"
          handler={handleChange}
          tag="Status"
          placeholder="Active + Inactive"
          selectOptions={[
            { label: "Active only", value: "true" },
            { label: "Inactive only", value: "false" },
          ]}
        />
      </FilterDrawer>

      {addOpen && (
        <MyModal
          isOpen={true}
          onClose={() => setAddOpen(false)}
          title="Add travel service"
        >
          <AddService onSuccess={() => setAddOpen(false)} />
        </MyModal>
      )}

      {editing && (
        <MyModal
          isOpen={true}
          onClose={() => setEditing(null)}
          title="Edit service"
        >
          <EditService service={editing} onSuccess={() => setEditing(null)} />
        </MyModal>
      )}

      <MyModal
        isOpen={contactsOpen}
        onClose={() => {
          setContactsOpen(false);
          setContactService(null);
        }}
        title={contactService ? `Contacts — ${contactService.name}` : "Contacts"}
        modalStyle="w-[90%] max-w-md max-h-[90vh] bg-(--card) rounded-2xl flex flex-col border border-(--table-border)"
      >
        <p className="text-sm text-(--muted) mb-3">
          Select people to link to this service.
        </p>
        <ul className="max-h-[50vh] space-y-2 overflow-y-auto">
          {(allContacts ?? []).map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-(--table-border) px-3 py-2 hover:bg-(--background)">
                <input
                  type="checkbox"
                  checked={selectedContactIds.includes(c.id)}
                  onChange={() => toggleContact(c.id)}
                />
                <span className="text-sm">
                  <span className="font-medium">{c.name}</span>
                  {c.phone ? (
                    <span className="block text-xs text-(--muted)">
                      {c.phone}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <Button
          primary
          className="mt-4"
          onClick={handleSaveContacts}
          isLoading={putContactsMut.isPending}
        >
          Save assignment
        </Button>
      </MyModal>
    </>
  );
}