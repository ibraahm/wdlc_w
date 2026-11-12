export type RequestAttachment = { name: string; url: string; kind?: string };

export type RequestMessage = { id: string; authorType: string; authorName: string | null; body: string; createdAt: string };

export type OfficeRequest = {
  id: string; type: string; subject: string; details: string; status: string;
  attachments: RequestAttachment[]; assignee: string | null; branchCode: string | null;
  regionalOfficeId: string | null; createdAt: string; updatedAt: string;
  agent?: { firstName: string; lastName: string; email: string } | null;
  messages?: RequestMessage[];
};
