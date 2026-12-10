import React, { useMemo, useState } from "react";
import {
  RiArrowDownSLine,
  RiErrorWarningFill,
  RiFolder3Fill,
  RiImageLine,
  RiPriceTag3Fill,
  RiStackFill,
} from "react-icons/ri";
import { Button, Card } from "../../ui";
import { useGetCategory } from "@/api/product";
import type { CategoryDetails, SubCategory } from "@/types/types";

type Props = {
  categoryId: number;
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/* ---------- Loading ---------- */
const ViewCategorySkeleton = () => (
  <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading category">
    <div className="space-y-2">
      <div className="h-8 w-2/3 rounded-lg bg-(--elevated)" />
      <div className="h-4 w-1/3 rounded-lg bg-(--elevated)" />
    </div>
    <div className="h-40 w-full rounded-xl bg-(--elevated)" />
    <div className="space-y-2">
      <div className="h-6 w-32 rounded-lg bg-(--elevated)" />
      <div className="h-4 w-full rounded-lg bg-(--elevated)" />
    </div>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 rounded-xl bg-(--elevated)" />
      ))}
    </div>
    <div className="space-y-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-14 rounded-xl bg-(--elevated)" />
      ))}
    </div>
  </div>
);

/* ---------- Error ---------- */
const ViewCategoryError = ({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center text-center gap-3 py-16">
    <RiErrorWarningFill className="text-red-500" size={48} />
    <h3 className="text-xl font-bold">Couldn&apos;t load category</h3>
    <p className="text-(--muted) max-w-sm">
      {message || "Something went wrong while fetching this category."}
    </p>
    {onRetry && (
      <Button primary type="button" className="rounded-xl! mt-2" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);

/* ---------- Sub-category accordion item ---------- */
const SubCategoryItem = ({ sub }: { sub: SubCategory }) => {
  const [open, setOpen] = useState(false);
  const count = sub.productTypes.length;
  const hasTypes = count > 0;

  return (
    <li className="rounded-xl border border-black/10 dark:border-white/10 overflow-hidden">
      <button
        type="button"
        onClick={() => hasTypes && setOpen((o) => !o)}
        aria-expanded={open}
        disabled={!hasTypes}
        className="w-full flex items-center justify-between gap-3 p-3 text-left disabled:cursor-default"
      >
        <div className="min-w-0">
          <p className="font-medium truncate">{sub.name}</p>
          {sub.description && (
            <p className="text-xs text-(--muted) truncate">{sub.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs rounded-full bg-(--elevated) px-2 py-1">
            {count} {count === 1 ? "type" : "types"}
          </span>
          {hasTypes && (
            <RiArrowDownSLine
              size={20}
              className={`transition-transform ${open ? "rotate-180" : ""}`}
            />
          )}
        </div>
      </button>

      {open && hasTypes && (
        <div className="flex flex-wrap gap-2 p-3 pt-0">
          {sub.productTypes.map((type) => (
            <span
              key={type.id}
              className="text-xs rounded-full border border-black/10 dark:border-white/10 px-3 py-1"
            >
              {type.name}
            </span>
          ))}
        </div>
      )}
    </li>
  );
};

/* ---------- Main ---------- */
const ViewCategory = ({ categoryId }: Props) => {
  const {
    data: response,
    isPending,
    error,
    refetch,
  } = useGetCategory(categoryId);

  // Assumes the hook returns the API body: { success, data, message }.
  // If your hook already unwraps it, use `const category = response`.
  const category: CategoryDetails | undefined = response;

  const stats = useMemo(() => {
    const subs = category?.subCategories ?? [];
    return {
      subCategories: subs.length,
      productTypes: subs.reduce((sum, s) => sum + s.productTypes.length, 0),
      emptySubCategories: subs.filter((s) => s.productTypes.length === 0).length,
    };
  }, [category]);

  if (isPending) return <ViewCategorySkeleton />;

  if (error || !category) {
    return (
      <ViewCategoryError
        message={error?.message ?? response?.message}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="overflow-auto pb-10">
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-2xl font-bold">{category.name}</h3>
          <p className="text-(--muted) text-sm">/{category.categorySlug}</p>
        </div>
        <span
          className={`shrink-0 text-xs font-medium rounded-full px-3 py-1 ${
            category.status
              ? "bg-green-500/15 text-green-600 dark:text-green-400"
              : "bg-gray-500/15 text-(--muted)"
          }`}
        >
          {category.status ? "Visible" : "Hidden"}
        </span>
      </div>

      {/* Image */}
      {category.image ? (
        <img
          src={category.image}
          alt={category.name}
          className="w-full h-50 object-cover rounded-xl"
        />
      ) : (
        <div className="w-full h-50 rounded-xl bg-(--elevated) flex flex-col items-center justify-center gap-1 text-(--muted)">
          <RiImageLine size={36} />
          <span className="text-sm">No image uploaded</span>
        </div>
      )}

      {/* Description */}
      <div className="my-4">
        <h4 className="text-xl font-bold">Description</h4>
        <p className="text-(--muted)">
          {category.description?.trim() || "No description provided."}
        </p>
      </div>

      {/* Metrics */}
      <div className="my-4">
        <h4 className="text-xl font-bold">Overview</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
          <Card className="bg-(--elevated)! shadow-none! p-2!">
            <RiFolder3Fill className="text-(--primary)" size={36} />
            <h4 className="mt-2">Sub-categories</h4>
            <h4 className="text-2xl font-bold">{stats.subCategories}</h4>
          </Card>
          <Card className="bg-(--elevated)! shadow-none! p-2!">
            <RiPriceTag3Fill className="text-amber-600 dark:text-amber-400" size={36} />
            <h4 className="mt-2">Product types</h4>
            <h4 className="text-2xl font-bold">{stats.productTypes}</h4>
          </Card>
          <Card className="bg-(--elevated)! shadow-none! p-2!">
            <RiStackFill className="text-(--primary)" size={36} />
            <h4 className="mt-2">Empty sub-categories</h4>
            <h4 className="text-2xl font-bold">{stats.emptySubCategories}</h4>
          </Card>
        </div>
      </div>

      {/* Sub-categories */}
      <div className="my-4">
        <h4 className="text-xl font-bold mb-2">Sub-categories</h4>
        {category.subCategories.length === 0 ? (
          <p className="text-(--muted)">No sub-categories yet.</p>
        ) : (
          <ul className="space-y-2">
            {category.subCategories.map((sub) => (
              <SubCategoryItem key={sub.id} sub={sub} />
            ))}
          </ul>
        )}
      </div>

      {/* Timestamps */}
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-xs text-(--muted)">
        <span>Created {formatDate(category.createdAt)}</span>
        <span>Updated {formatDate(category.updatedAt)}</span>
      </div>
    </div>
  );
};

export default ViewCategory;