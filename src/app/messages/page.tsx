import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MessagesInbox } from "@/components/messages/MessagesInbox";
import { StudentShell } from "@/components/layout/StudentShell";
import { auth } from "@/lib/auth/config";
import { getSafeLoginCallbackUrl } from "@/lib/auth/safe-login-callback";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    conversationId?: string | string[];
    pendingInquiry?: string | string[];
  }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);

  if (!session) {
    const callbackPath =
      params.pendingInquiry === "1"
        ? "/messages?pendingInquiry=1"
        : typeof params.conversationId === "string"
          ? getSafeLoginCallbackUrl(
              `/messages?conversationId=${encodeURIComponent(params.conversationId)}`,
            )
          : "/messages";
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackPath)}`);
  }

  if (session.user.role !== "STUDENT" && session.user.role !== "OWNER") {
    notFound();
  }

  const currentUser = {
    name: session.user.name,
    email: session.user.email,
    avatar: session.user.image,
    role: session.user.role,
  };

  if (session.user.role === "STUDENT") {
    return (
      <StudentShell
        active="messages"
        description="Conversations with hosts about stays and inquiries."
        title="Messages"
        user={currentUser}
      >
        <MessagesInbox
          currentUser={currentUser}
          currentUserId={session.user.id}
          embedded
        />
      </StudentShell>
    );
  }

  return (
    <>
      <MessagesInbox
        currentUserId={session.user.id}
        currentUser={{
          name: session.user.name,
          email: session.user.email,
          avatar: session.user.image,
          role: session.user.role,
        }}
      />
    </>
  );
}
