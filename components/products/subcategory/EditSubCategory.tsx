"use client";
import {
  AddCategoryForm,
  AddSubCategoryForm,
  SubCategoryDeets,
} from "@/types/types";
import { FormEvent, useEffect, useState } from "react";
import { Button, FileUpload, Input, Switch } from "../../ui";
import {
  useAddSubCategory,
  useGetCategories,
  useGetSubCat,
  useUpdateSubCat,
} from "@/api/product";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useNestedForm } from "@/hooks/use-nested-form";
import { AxiosError } from "axios";
import { RiErrorWarningFill, RiLoader5Line } from "react-icons/ri";

type SelectType = {
  label: string;
  value: string;
};

type FormProps = {
  subCategoryId: number;
  subCategory: SubCategoryDeets;
  categories: [];
  onSuccess: () => void;
};

const defaultValues: AddSubCategoryForm = {
  name: "",
  categoryId: 0,
  description: "",
  status: false,
};

type Props = {
  subCategoryId: number;
  onSuccess: () => void;
};

const EditSubCategory = ({ subCategoryId, onSuccess }: Props) => {
  const { data: categories = [], isPending: catsPending } = useGetCategories();
  const {
    data: subCategory,
    isPending: subCatPending,
    error: subCatError,
  } = useGetSubCat(subCategoryId);

  if (subCatPending || catsPending) {
    return (
      <div className="h-full flex justify-center items-center">
        <RiLoader5Line className="animate-spin text-(--primary)" size={60} />
      </div>
    );
  }

  if (subCatError || !subCategory) {
    return (
      <div className="h-full flex flex-col gap-2 justify-center items-center">
        <RiErrorWarningFill className="text-red-500" size={60} />
        <p>Error occurred while fetching sub-category data.</p>
      </div>
    );
  }

  return (
    <EditSubCategoryForm
      key={subCategoryId}
      subCategoryId={subCategoryId}
      subCategory={subCategory}
      categories={categories}
      onSuccess={onSuccess}
    />
  );
};

const EditSubCategoryForm = ({
  subCategoryId,
  subCategory,
  categories,
  onSuccess,
}: FormProps) => {
  // initial values are correct from the very first render, so no useEffect is needed
  const { formValues, setFormValues, handleChange } =
    useNestedForm<AddSubCategoryForm>({
      name: subCategory.name ?? "",
      categoryId: subCategory.categoryId ?? 0,
      description: subCategory.description ?? "",
      status: false,
    });
  const { mutateAsync: editSubCategory, isPending } =
    useUpdateSubCat(subCategoryId);
  const { toast } = useToast();

  const options = categories.map((c: any) => ({ label: c.name, value: c.id }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const data = formValues;

    try {
      const res = await editSubCategory(data);

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description: "Category updated",
          duration: 2000,
        });

        setFormValues(defaultValues);
      } else {
        toast({
          variant: "danger",
          title: "Error",
          description: "Something went wrong",
          duration: 2000,
        });
      }
    } catch (error: unknown) {
      const err = error as AxiosError<{ message: string }>;

      toast({
        variant: "danger",
        title: "Error",
        description:
          err.response?.data?.message || err.message || "Something went wrong",
        duration: 3000,
      });
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter category name"
          tag="Category Name"
          name="name"
          value={formValues.name}
          handler={handleChange}
        />
        <Input
          element="select"
          placeholder="Select Parent Category"
          tag="Parent Category"
          name="categoryId"
          value={formValues.categoryId!}
          handler={handleChange}
          selectOptions={options}
        />
        <FileUpload
          label="Category Image"
          name="image"
          fileType="image"
          maxSizeMB={3}
          onFilesChange={(files) =>
            setFormValues({ ...formValues, image: files[0] })
          }
        />
        <Input
          element="textarea"
          tag="Description"
          placeholder="Enter category description"
          name="description"
          value={formValues.description}
          handler={handleChange}
        />
        <div className="flex items-center justify-between mb-4 py-2">
          <span className="text-sm font-medium">Visibility</span>
          <Switch
            label="Visibility"
            checked={formValues.status!}
            onChange={(v) => setFormValues((prev) => ({ ...prev, status: v }))}
          />
        </div>
        <Button
          primary
          isFullWidth
          className="rounded-xl!"
          disabled={isPending}
        >
          {isPending ? "Saving Changes..." : "Save Changes"}
        </Button>
      </form>
    </>
  );
};

// const EditSubCategory = ({ subCategoryId }: Props) => {
//   const { formValues, setFormValues, handleChange } = useNestedForm<AddSubCategoryForm>(defaultValues);
//   const { data: getCategories = [], isPending: isGetCategoriesLoading, error } = useGetCategories();
//   const { data: subCategory, isPending: subCatPending, error: subCatError } = useGetSubCat(subCategoryId);
//   const { mutateAsync: editSubCategory, isPending: isSubCategoryPending } = useUpdateSubCat(subCategoryId);
//   const { toast } = useToast();

//   useEffect(() => {
//     if(subCategory) {
//       setFormValues({
//         name: subCategory.name ?? '',
//         categoryId: subCategory.categoryId ?? 0,
//         description: subCategory.description ?? '',
//         status: false
//       })
//     }
//   }, [subCategory]);

//   const options: SelectType[] = getCategories.map((category: any) => ({ label: category.name, value: category.id }));

//   const handleSubmit = async (e: FormEvent) => {
//     e.preventDefault();

//     const data = formValues;

//     try {
//       const res = await editSubCategory(data);

//       if(res.status === 200 || res.status === 201) {
//         toast({
//           variant: "success",
//           title: "Success",
//           description: "Category updated",
//           duration: 2000
//         });

//         setFormValues(defaultValues);
//       } else {
//         toast({
//           variant: "danger",
//           title: "Error",
//           description: "Something went wrong",
//           duration: 2000
//         });
//       }
//     } catch (error: unknown) {
//       const err = error as AxiosError<{ message: string }>;

//       toast({
//         variant: "danger",
//         title: "Error",
//         description:
//           err.response?.data?.message || err.message || "Something went wrong",
//         duration: 3000,
//       });
//     }
//   }

//   return (
//     <>
//       {
//         subCatPending ? (
//           <div className="h-full flex justify-center items-center">
//             <RiLoader5Line className="animate-spin text-(--primary)" size={60} />
//           </div>
//         ) : subCatError ? (
//           <div className="h-full flex flex-col gap-2 justify-center items-center">
//             <RiErrorWarningFill className="animate-spin text-red-500" size={60} />
//             <p>Error occurred while fetching sub-category data.</p>
//           </div>
//         ) : (
//           <form onSubmit={handleSubmit}>
//             <Input
//               input_type="text"
//               element="input"
//               placeholder="Enter category name"
//               tag="Category Name"
//               name="name"
//               value={formValues.name}
//               handler={handleChange}
//             />
//             <Input
//               element="select"
//               placeholder="Select Parent Category"
//               tag="Parent Category"
//               name="categoryId"
//               value={formValues.categoryId!}
//               handler={handleChange}
//               selectOptions={options}
//             />
//             <FileUpload
//               label="Category Image"
//               name="image"
//               fileType="image"
//               maxSizeMB={3}
//               onFilesChange={(files) => setFormValues({ ...formValues, image: files[0] })}
//             />
//             <Input
//               element="textarea"
//               tag="Description"
//               placeholder="Enter category description"
//               name="description"
//               value={formValues.description}
//               handler={handleChange}
//             />
//             <Button primary isFullWidth className="rounded-xl!" disabled={isSubCategoryPending}>
//               {isSubCategoryPending ? 'Adding Sub-Category...' : 'Add Sub-Category' }
//             </Button>
//           </form>
//         )
//       }
//     </>
//   )
// }

export default EditSubCategory;
