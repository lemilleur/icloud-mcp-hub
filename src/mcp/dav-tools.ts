import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CalendarService } from "../calendar/service.js";
import { canDelete, type IcloudConfig } from "../config.js";
import type { ContactsService } from "../contacts/service.js";
import {
  DESTRUCTIVE_ANNOTATIONS,
  READ_ONLY_ANNOTATIONS,
  WRITE_ANNOTATIONS,
  displayTool,
  errorResult,
  jsonResult,
} from "./common.js";

export function registerCalendarTools(
  server: McpServer,
  calendar: CalendarService,
  config: IcloudConfig,
): void {
  const calendarArg = z
    .string()
    .optional()
    .describe(
      "Calendar display name or href. Defaults to the primary VEVENT calendar.",
    );

  server.registerTool(
    "list_calendars",
    {
      ...displayTool("Показать календари iCloud", READ_ONLY_ANNOTATIONS),
      description:
        "List CalDAV calendars that hold VEVENT objects (not Reminders/VTODO).",
      inputSchema: z.object({}),
    },
    async () => {
      try {
        return jsonResult({ calendars: await calendar.listCalendars() });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    "list_events",
    {
      ...displayTool("Показать события в календаре", READ_ONLY_ANNOTATIONS),
      description:
        "List events in a date range. Recurring events are expanded. Times are converted into ICLOUD_TIMEZONE unless you pass timezone.",
      inputSchema: z.object({
        calendar: calendarArg,
        start: z.string().describe("Range start (ISO-8601)."),
        end: z.string().describe("Range end (ISO-8601)."),
        timezone: z.string().optional(),
        limit: z.number().int().min(1).max(500).optional(),
      }),
    },
    async (args) => {
      try {
        const events = await calendar.listEvents(args);
        return jsonResult({ count: events.length, events });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    "get_event",
    {
      ...displayTool("Открыть событие в календаре", READ_ONLY_ANNOTATIONS),
      description: "Fetch one event by href (preferred) or uid.",
      inputSchema: z.object({
        href: z.string().optional(),
        uid: z.string().optional(),
        calendar: calendarArg,
        timezone: z.string().optional(),
      }),
    },
    async (args) => {
      try {
        return jsonResult(await calendar.getEvent(args));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    "list_invitations",
    {
      ...displayTool("Показать приглашения на встречи", READ_ONLY_ANNOTATIONS),
      description:
        "List scheduling REQUEST objects / NEEDS-ACTION attendees from the CalDAV schedule inbox when iCloud exposes it.",
      inputSchema: z.object({ timezone: z.string().optional() }),
    },
    async (args) => {
      try {
        return jsonResult({
          invitations: await calendar.listInvitations(args.timezone),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  if (config.permissions.allowCalendarWrite) {
    server.registerTool(
      "create_calendar",
      {
        ...displayTool("Создать календарь iCloud", WRITE_ANNOTATIONS),
        description:
          "[WRITE] MKCALENDAR a new VEVENT calendar. Requires ICLOUD_ALLOW_CALENDAR_WRITE.",
        inputSchema: z.object({ name: z.string().min(1) }),
      },
      async (args) => {
        try {
          return jsonResult(await calendar.createCalendar(args.name));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
    server.registerTool(
      "create_event",
      {
        ...displayTool("Создать событие в календаре", WRITE_ANNOTATIONS),
        description:
          "[WRITE] Create a VEVENT via CalDAV PUT. Optional attendees (mailto) are written as ATTENDEE with RSVP=TRUE; iCloud CalDAV scheduling sends the invites. Requires ICLOUD_ALLOW_CALENDAR_WRITE.",
        inputSchema: z.object({
          calendar: calendarArg,
          title: z.string().min(1),
          start: z.string(),
          end: z.string().optional(),
          allDay: z.boolean().optional(),
          timezone: z.string().optional(),
          location: z.string().optional(),
          notes: z.string().optional(),
          alarmMinutesBefore: z.number().int().min(0).optional(),
          attendees: z
            .array(
              z.object({
                email: z.string(),
                name: z.string().optional(),
              }),
            )
            .optional(),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await calendar.createEvent(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
    server.registerTool(
      "update_event",
      {
        ...displayTool("Изменить событие в календаре", WRITE_ANNOTATIONS),
        description:
          "[WRITE] PATCH fields on an existing VEVENT (CalDAV PUT). Requires ICLOUD_ALLOW_CALENDAR_WRITE.",
        inputSchema: z.object({
          href: z.string(),
          etag: z.string().optional(),
          title: z.string().optional(),
          start: z.string().optional(),
          end: z.string().optional(),
          allDay: z.boolean().optional(),
          timezone: z.string().optional(),
          location: z.string().optional(),
          notes: z.string().optional(),
          attendees: z
            .array(z.object({ email: z.string(), name: z.string().optional() }))
            .optional(),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await calendar.updateEvent(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
    server.registerTool(
      "respond_to_invitation",
      {
        ...displayTool("Ответить на приглашение на встречу", WRITE_ANNOTATIONS),
        description:
          "[WRITE] Set your ATTENDEE PARTSTAT to ACCEPTED, DECLINED, or TENTATIVE on the invitation resource. Requires ICLOUD_ALLOW_CALENDAR_WRITE.",
        inputSchema: z.object({
          href: z.string(),
          partstat: z.enum(["ACCEPTED", "DECLINED", "TENTATIVE"]),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await calendar.respondToInvitation(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
  }

  if (canDelete(config.permissions, "calendar")) {
    server.registerTool(
      "delete_event",
      {
        ...displayTool("Удалить событие из календаря", DESTRUCTIVE_ANNOTATIONS),
        description:
          "[WRITE] DELETE a VEVENT resource. Requires ICLOUD_ALLOW_DELETE (default false).",
        inputSchema: z.object({ href: z.string() }),
      },
      async (args) => {
        try {
          return jsonResult(await calendar.deleteEvent(args.href));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
  }
}

export function registerContactTools(
  server: McpServer,
  contacts: ContactsService,
  config: IcloudConfig,
): void {
  server.registerTool(
    "list_contacts",
    {
      ...displayTool("Найти контакты iCloud", READ_ONLY_ANNOTATIONS),
      description:
        "Search/list CardDAV contacts (people, not groups). Optional FN/email substring filter.",
      inputSchema: z.object({
        query: z.string().optional(),
        limit: z.number().int().min(1).max(200).optional(),
      }),
    },
    async (args) => {
      try {
        return jsonResult({ contacts: await contacts.listContacts(args) });
      } catch (error) {
        return errorResult(error);
      }
    },
  );
  server.registerTool(
    "list_contact_groups",
    {
      ...displayTool("Показать группы контактов", READ_ONLY_ANNOTATIONS),
      description:
        "List CardDAV groups (X-ADDRESSBOOKSERVER-KIND: group) when the address book has them.",
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional(),
      }),
    },
    async (args) => {
      try {
        return jsonResult({
          groups: await contacts.listContacts({ ...args, groupsOnly: true }),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );
  server.registerTool(
    "get_contact",
    {
      ...displayTool("Открыть контакт", READ_ONLY_ANNOTATIONS),
      description: "Fetch one vCard by href or uid.",
      inputSchema: z.object({
        href: z.string().optional(),
        uid: z.string().optional(),
      }),
    },
    async (args) => {
      try {
        return jsonResult(await contacts.getContact(args));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  if (config.permissions.allowContactsWrite) {
    server.registerTool(
      "create_contact",
      {
        ...displayTool("Создать контакт", WRITE_ANNOTATIONS),
        description:
          "[WRITE] PUT a new vCard into the iCloud address book. Requires ICLOUD_ALLOW_CONTACTS_WRITE.",
        inputSchema: z.object({
          fn: z.string().min(1).describe("Full name."),
          emails: z.array(z.string()).optional(),
          phones: z.array(z.string()).optional(),
          org: z.string().optional(),
          note: z.string().optional(),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await contacts.createContact(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
    server.registerTool(
      "update_contact",
      {
        ...displayTool("Изменить контакт или группу", WRITE_ANNOTATIONS),
        description:
          "[WRITE] Replace fields on an existing vCard. Requires ICLOUD_ALLOW_CONTACTS_WRITE.",
        inputSchema: z.object({
          href: z.string(),
          fn: z.string().optional(),
          emails: z.array(z.string()).optional(),
          phones: z.array(z.string()).optional(),
          org: z.string().optional(),
          note: z.string().optional(),
          members: z
            .array(z.string())
            .optional()
            .describe("Group member UIDs."),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await contacts.updateContact(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
    server.registerTool(
      "create_contact_group",
      {
        ...displayTool("Создать группу контактов", WRITE_ANNOTATIONS),
        description:
          "[WRITE] Create an iCloud CardDAV group (X-ADDRESSBOOKSERVER-KIND). Requires ICLOUD_ALLOW_CONTACTS_WRITE.",
        inputSchema: z.object({
          name: z.string().min(1),
          memberUids: z.array(z.string()).optional(),
        }),
      },
      async (args) => {
        try {
          return jsonResult(await contacts.createGroup(args));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
  }

  if (canDelete(config.permissions, "contacts")) {
    server.registerTool(
      "delete_contact",
      {
        ...displayTool("Удалить контакт или группу", DESTRUCTIVE_ANNOTATIONS),
        description:
          "[WRITE] DELETE a vCard resource. Requires ICLOUD_ALLOW_DELETE (default false).",
        inputSchema: z.object({ href: z.string() }),
      },
      async (args) => {
        try {
          return jsonResult(await contacts.deleteContact(args.href));
        } catch (error) {
          return errorResult(error);
        }
      },
    );
  }
}
