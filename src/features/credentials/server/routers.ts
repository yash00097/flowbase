import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import z from "zod";
import { PAGINATION } from "@/config/constants";
import { CredentialType } from "@/generated/prisma";
import { encrypt } from "@/lib/encryption";
import { TRPCError } from "@trpc/server";
import { CREDENTIAL_TYPES } from "../lib/credential-types";

export const credentialsRouter = createTRPCRouter({
    create: protectedProcedure
        .input(
            z.object({
                name: z.string().min(1, "Name is required"),
                type: z.enum(CredentialType),
                value: z.string().trim().min(1, "Value is required")
            })
        )
        .mutation(({ ctx, input }) => {
            const { name, type, value } = input;

            const message = CREDENTIAL_TYPES[type].validateValue?.(value);
            if (message) throw new TRPCError({ code: "BAD_REQUEST", message });

            return prisma.credential.create({
                data: {
                    userId: ctx.auth.user.id,
                    name,
                    type,
                    value: encrypt(value),
                },
            });
        }),
    remove: protectedProcedure
        .input(z.object({ id: z.string() }))
        .mutation(({ ctx, input }) => {
            return prisma.credential.delete({
                where: {
                    id: input.id,
                    userId: ctx.auth.user.id,
                },
            });
        }),
    update: protectedProcedure
        .input(
            z.object({ 
                id: z.string(), 
                name: z.string().min(1, "Name is required"),
                type: z.enum(CredentialType),
                value: z.string().trim().min(1, "Value is required").optional(),
            })
        )
        .mutation(async({ ctx, input }) => {
            // type is accepted for client compatibility but never written: nodes reference this credential's provider.
            const { id, name, value } = input;
            const where = { id, userId: ctx.auth.user.id };
            const existing = await prisma.credential.findUniqueOrThrow({
                where,
                select: { value: true, type: true },
            });
            // A stale form may send back the stored ciphertext; re-encrypting it would corrupt the secret.
            const hasNewValue = value !== undefined && value !== existing.value;

            if (hasNewValue) {
                const message = CREDENTIAL_TYPES[existing.type].validateValue?.(value);
                if (message) throw new TRPCError({ code: "BAD_REQUEST", message });
            }

            return prisma.credential.update({
                where,
                data: {
                    name,
                    ...(hasNewValue && { value: encrypt(value) }),
                },
            });
        }),
    getOne: protectedProcedure
        .input(z.object({ id: z.string() }))
        .query(({ ctx, input }) => {
            return prisma.credential.findUniqueOrThrow({
                where: {
                    id: input.id,
                    userId: ctx.auth.user.id,
                },
                select: { id: true, name: true, type: true, createdAt: true, updatedAt: true },
            });
        }),
    getMany: protectedProcedure
        .input(
            z.object({
                page: z.number().default(PAGINATION.DEFAULT_PAGE),
                pageSize: z
                    .number()
                    .min(PAGINATION.MIN_PAGE_SIZE)
                    .max(PAGINATION.MAX_PAGE_SIZE)
                    .default(PAGINATION.DEFAULT_PAGE_SIZE),
                search: z.string().default(""),
            })
        )
        .query(async({ ctx, input }) => {
            const { page, pageSize, search } = input;

            const [items,totalCount] = await Promise.all([
                prisma.credential.findMany({
                    skip: (page - 1) * pageSize,
                    take: pageSize,
                    where: {
                        userId: ctx.auth.user.id,
                        name: {
                            contains: search,
                            mode: "insensitive",
                        },
                    },
                    orderBy: {
                        updatedAt: "desc",
                    },
                }),
                prisma.credential.count({
                    where: {
                        userId: ctx.auth.user.id,
                        name: {
                            contains: search,
                            mode: "insensitive",
                        },
                    },
                }),
            ]);
            const totalPages = Math.ceil(totalCount / pageSize);
            const hasNextPage = page < totalPages;
            const hasPreviousPage = page > 1;

            return{
                items,
                page,
                pageSize,
                totalCount,
                totalPages,
                hasNextPage,
                hasPreviousPage,
            }
            
        }),
    getByType: protectedProcedure
        .input(
            z.object({
            type: z.enum(CredentialType),
            })
        )
        .query(({ input, ctx }) => {
            const { type } = input;

            return prisma.credential.findMany({
                where: { 
                    type, 
                    userId: ctx.auth.user.id 
                },
                select: { id: true, name: true, type: true },
                orderBy: {
                    updatedAt: "desc",
                },
            });
        }),
});
