"use client";

import { ArrowLeft } from "@/components/icons/HostelloIcons";
import { useEffect, useState } from "react";
import { ConversationList } from "@/components/messages/ConversationList";
import { ConversationThread } from "@/components/messages/ConversationThread";
import { useMessagesInbox } from "@/components/messages/useMessagesInbox";
import { HostelloBrand } from "@/components/brand/HostelloBrand";
import {
  BrowseAccountMenu,
  type BrowseAccountUser,
} from "@/components/auth/BrowseAccountMenu";
import { ScrollAwareSurface } from "@/components/layout/ScrollAwareSurface";

interface MessagesInboxProps {
  currentUserId: string;
  currentUser: BrowseAccountUser;
  /** Render inside another page frame (the student shell) instead of owning the page. */
  embedded?: boolean;
}

export function MessagesInbox({
  currentUserId,
  currentUser,
  embedded = false,
}: MessagesInboxProps) {
  const inbox = useMessagesInbox();
  const [mobileThreadVisible, setMobileThreadVisible] = useState(
    Boolean(inbox.selectedConversationId),
  );

  useEffect(() => {
    setMobileThreadVisible(Boolean(inbox.selectedConversationId));
  }, [inbox.selectedConversationId]);

  const Root = embedded ? "div" : "main";

  return (
    <Root
      {...(embedded ? {} : { id: "main-content" })}
      className={
        embedded
          ? "grid gap-4"
          : "flex flex-1 flex-col bg-canvas [@media(max-width:720px)]:pb-[calc(64px+env(safe-area-inset-bottom))]"
      }
    >
      {embedded ? null : (
        <ScrollAwareSurface
          as="header"
          className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-5 bg-surface px-5 py-3 md:px-8"
          scrolledClassName="shadow-[0_4px_12px_rgb(0_0_0_/_8%)]"
        >
          <HostelloBrand
            className="inline-flex items-center font-black tracking-[-0.04em] text-ink no-underline [@media(max-width:720px)]:hidden"
          />
          <div className="inline-flex items-center gap-4">
            <BrowseAccountMenu user={currentUser} />
          </div>
        </ScrollAwareSurface>
      )}

      {inbox.hasPendingInquiry && (
        <section
          className={`rounded-lg border border-line bg-warn-soft p-4 text-warn-ink ${embedded ? "" : "mx-5 mt-4 md:mx-8"}`}
          aria-live="polite"
        >
          {!inbox.pendingError ? (
            <p role="status">Sending your saved inquiry…</p>
          ) : (
            <>
              <p role="alert">{inbox.pendingError}</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  className="min-h-11 rounded-lg border border-line bg-surface px-4 text-label font-semibold text-ink hover:border-brand btn-secondary"
                  onClick={inbox.retryPendingInquiry}
                  type="button"
                >
                  Retry delivery
                </button>
                <button
                  className="min-h-11 rounded-lg border border-line bg-transparent px-4 text-label font-semibold text-ink hover:border-brand btn-secondary"
                  onClick={inbox.cancelPendingInquiry}
                  type="button"
                >
                  Discard saved inquiry
                </button>
              </div>
            </>
          )}
        </section>
      )}

      <div
        className={
          embedded
            ? "grid h-[calc(100dvh-12rem)] min-h-[34rem] [&_textarea]:min-h-14! grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-line bg-surface min-[721px]:h-[calc(100dvh-11rem)] min-[721px]:min-h-[30rem] min-[721px]:[&_textarea]:min-h-[84px]! min-[721px]:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] min-[1024px]:grid-cols-[minmax(300px,360px)_minmax(0,1fr)] [&>*]:h-full [&>*]:min-h-0 [&>*]:overflow-hidden [&_[aria-live=polite]]:min-h-0"
            : "grid min-h-[calc(100dvh-72px)] flex-1 grid-cols-[minmax(320px,390px)_minmax(0,1fr)] overflow-hidden border-b border-line bg-surface [@media(max-width:720px)]:min-h-[calc(100dvh-136px)] [@media(max-width:720px)]:grid-cols-1"
        }
      >
        <div
          className={`min-w-0 ${mobileThreadVisible ? "[@media(max-width:720px)]:hidden" : ""}`}
        >
          <ConversationList
            conversations={inbox.conversations}
            embedded={embedded}
            currentUserId={currentUserId}
            error={inbox.listError}
            loading={inbox.listLoading}
            onLoadMore={inbox.loadMoreConversations}
            onRetry={() => void inbox.loadConversationList(1)}
            onSelect={(conversationId) => {
              inbox.selectConversation(conversationId);
              setMobileThreadVisible(true);
            }}
            page={inbox.conversationPage}
            paging={inbox.listPaging}
            searchQuery={inbox.searchQuery}
            onSearchChange={inbox.setSearchQuery}
            onUnreadOnlyChange={inbox.setUnreadOnly}
            onRefresh={() => void inbox.loadConversationList(1)}
            selectedConversationId={inbox.selectedConversationId}
            unreadOnly={inbox.unreadOnly}
          />
        </div>
        <div
          className={`min-w-0 ${embedded ? "flex flex-col" : ""} ${mobileThreadVisible ? "" : "[@media(max-width:720px)]:hidden"}`}
        >
          <button
            aria-label="Back to inbox"
            className="hidden min-h-11 w-full items-center gap-2 border-0 border-b border-line bg-transparent px-5 text-label font-semibold text-ink [@media(max-width:720px)]:flex"
            onClick={() => setMobileThreadVisible(false)}
            type="button"
          >
            <ArrowLeft aria-hidden="true" size={18} />
            Back to inbox
          </button>
          <ConversationThread
            conversationId={inbox.selectedConversationId}
            currentUserId={currentUserId}
            error={inbox.threadError}
            loading={inbox.threadLoading}
            message={inbox.message}
            messages={inbox.visibleMessages}
            onLoadOlder={() => void inbox.loadOlderMessages()}
            onMessageChange={inbox.setMessage}
            onRefresh={() => {
              if (inbox.selectedConversationId) {
                void inbox.refreshThread(inbox.selectedConversationId, true);
              }
            }}
            onRetry={() => {
              if (inbox.selectedConversationId) {
                void inbox.refreshThread(inbox.selectedConversationId, true);
              }
            }}
            onSend={(event) => void inbox.sendMessage(event)}
            pendingInquiry={inbox.hasPendingInquiry}
            refreshing={inbox.threadRefreshing}
            sendError={inbox.sendError}
            sending={inbox.sending}
            thread={inbox.selectedThread}
          />
        </div>
      </div>
    </Root>
  );
}
