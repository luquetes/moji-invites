import type { Guest } from "@/lib/types";
import { formatDateShort } from "@/lib/format";

const labels = {
  accepted: "Aceptó",
  declined: "Rechazó",
  pending: "Pendiente",
};

function statusClass(status: Guest["status"]) {
  if (status === "accepted") return "text-sage";
  if (status === "declined") return "text-rose";
  return "text-ink/50";
}

export function GuestTable({ guests }: { guests: Guest[] }) {
  return (
    <>
      <div className="space-y-3 md:hidden">
        {guests.map((guest) => (
          <article
            key={guest.id}
            className="rounded-[20px] border border-ink/10 bg-paper px-4 py-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{guest.name}</p>
                {guest.email ? (
                  <p className="truncate text-xs text-ink/50">{guest.email}</p>
                ) : null}
              </div>
              <span className={`shrink-0 text-sm ${statusClass(guest.status)}`}>
                {labels[guest.status]}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-ink/55">
              <div>
                <dt className="uppercase tracking-widest text-ink/35">+1</dt>
                <dd>{guest.plusOnes}</dd>
              </div>
              <div>
                <dt className="uppercase tracking-widest text-ink/35">Fecha</dt>
                <dd>{guest.respondedAt ? formatDateShort(guest.respondedAt) : "—"}</dd>
              </div>
              {guest.songSuggestion ? (
                <div className="col-span-2">
                  <dt className="uppercase tracking-widest text-ink/35">Canción</dt>
                  <dd className="break-words text-ink/70">{guest.songSuggestion}</dd>
                </div>
              ) : null}
              {guest.message ? (
                <div className="col-span-2">
                  <dt className="uppercase tracking-widest text-ink/35">Mensaje</dt>
                  <dd className="break-words text-ink/70">{guest.message}</dd>
                </div>
              ) : null}
            </dl>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-[24px] border border-ink/10 md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-cream text-xs uppercase tracking-widest text-ink/50">
            <tr>
              <th className="px-4 py-3">Invitado</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">+1</th>
              <th className="px-4 py-3">Canción</th>
              <th className="px-4 py-3">Mensaje</th>
              <th className="px-4 py-3">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((guest) => (
              <tr key={guest.id} className="border-t border-ink/5">
                <td className="px-4 py-3">
                  <p className="font-medium">{guest.name}</p>
                  <p className="text-xs text-ink/50">{guest.email}</p>
                </td>
                <td className={`px-4 py-3 ${statusClass(guest.status)}`}>
                  {labels[guest.status]}
                </td>
                <td className="px-4 py-3">{guest.plusOnes}</td>
                <td className="max-w-[10rem] truncate px-4 py-3 text-ink/60">
                  {guest.songSuggestion || "—"}
                </td>
                <td className="max-w-[14rem] truncate px-4 py-3 text-ink/60">
                  {guest.message || "—"}
                </td>
                <td className="px-4 py-3 text-ink/50">
                  {guest.respondedAt ? formatDateShort(guest.respondedAt) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
