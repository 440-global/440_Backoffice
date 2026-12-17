"use client";
import { useEffect } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { RiBold, RiItalic, RiListUnordered, RiListOrdered } from "react-icons/ri";
import { cn } from "./utils";

type Props = {
  tag?: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

const ToolbarButton = ({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label: string;
}) => (
  <button
    type="button" // prevents accidental form submit
    aria-label={label}
    onClick={onClick}
    className={cn(
      "rounded p-1.5 text-(--text-muted) hover:bg-(--elevatedHover)",
      active && "bg-(--elevatedHover) text-(--primary)"
    )}
  >
    {children}
  </button>
);

const Toolbar = ({ editor }: { editor: Editor }) => (
  <div className="flex gap-1 border-b border-(--table-border) p-1.5">
    <ToolbarButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
      <RiBold size={16} />
    </ToolbarButton>
    <ToolbarButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
      <RiItalic size={16} />
    </ToolbarButton>
    <ToolbarButton label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
      <RiListUnordered size={16} />
    </ToolbarButton>
    <ToolbarButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
      <RiListOrdered size={16} />
    </ToolbarButton>
  </div>
);

export function RichTextEditor({ value, onChange, placeholder, tag }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: false, blockquote: false, codeBlock: false }),
      Placeholder.configure({ placeholder: placeholder ?? "Describe the product…" }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "min-h-[140px] p-3 text-sm focus:outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
      },
    },
  });

  // Sync when the form value changes from outside (reset, edit mode, loaded draft)
  useEffect(() => {
    if (editor && value !== (editor.isEmpty ? "" : editor.getHTML())) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  return (
    <>
      {
        tag &&
        <p className="font-semibold mb-1">{tag}</p>
      }
      <div className="rounded-md border border-(--table-border) bg-(--surface) focus-within:border-(--primary)">
        <Toolbar editor={editor} />
        <EditorContent editor={editor} />
      </div>
    </>
  );
}