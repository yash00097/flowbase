"use client";

import { formatDistanceToNow} from "date-fns";
import { EmptyView,
         EntityContainer, 
         EntityHeader, 
         EntityItem, 
         EntityList, 
         EntityPagination, 
         EntitySearch, 
         ErrorView, 
         LoadingView } from "@/components/entity-components";
import { useRouter } from "next/navigation";
import { useEntitySearch } from "@/hooks/use-entity-search";
import { useCredentialsParams } from "../hooks/use-credentials-params";
import { useRemoveCredential, useSuspenseCredentials } from "../hooks/use-credentials";
import { Credential, CredentialType } from "@/generated/prisma";
import { AI_PROVIDERS } from "@/features/executions/lib/ai-providers";
import Image from "next/image";

export const CredentialsSearch = () => {
    const [params, setParams] = useCredentialsParams();
    const { searchValue, onSearchChange } = useEntitySearch({
        params,
        setParams,
    });
    return (
        <EntitySearch 
            value={searchValue}
            onChange={onSearchChange}
            placeholder="Search credentials"
        />
    );
}

export const CredentialsList = () => {
    const  credentials = useSuspenseCredentials();

    return (
        <EntityList
            items={credentials.data.items}
            renderItem={(credential) =>  <CredentialItem data={credential} />}
            getKey={(credential) => credential.id}
            emptyView={<CredentialsEmpty />}
        />
    );
}

export const CredentialsHeader = ({disabled}: {disabled?: boolean}) => {
    return (
            <EntityHeader
                title="Credentials"
                description="Create and manage your credentials"
                newButtonHref="/credentials/new"
                newButtonLabel="New credential"
                disabled={disabled} 
            />    
    )
}

export const CredentialsPagination = () => {
    const credentials = useSuspenseCredentials();
    const [params, setParams] = useCredentialsParams();
    return (
        <EntityPagination
            disabled={credentials.isFetching}
            page={credentials.data.page}
            totalPages={credentials.data.totalPages}
            onPageChange={(page) => setParams({ ...params,page })}
        />
    );
}

export const CredentialsContainer = ({children}: {children: React.ReactNode}) => {
    return (
        <EntityContainer
            header={<CredentialsHeader />}
            search={<CredentialsSearch />}
            pagination={<CredentialsPagination />}
        >
            {children}
        </EntityContainer>
    );
}

export const CredentialsLoading = () => {
    return <LoadingView message="loading credentials..."/>;
};

export const CredentialsError = () => {
    return <ErrorView message="error loading credentials"/>;
};

export const CredentialsEmpty = () => {
    const router = useRouter();

    const handleCreate = () => {
        router.push(`/credentials/new`);
    }
    return  (
        <EmptyView
            onNew={handleCreate}
            message="You haven't created any credentials yet. Get started by creating a new credential."
        /> 
    );
}

const credentialLogos: Record<CredentialType, string> = {
  [CredentialType.OPENAI]: "/logos/openai.svg",
  [CredentialType.ANTHROPIC]: "/logos/anthropic.svg",
  [CredentialType.GEMINI]: "/logos/gemini.svg",
  [CredentialType.TELEGRAM]: "/logos/telegram.svg",
  [CredentialType.DEEPSEEK]: AI_PROVIDERS.deepseek.logo,
  [CredentialType.XAI]: AI_PROVIDERS.xai.logo,
  [CredentialType.MOONSHOT]: AI_PROVIDERS.moonshot.logo,
  [CredentialType.QWEN]: AI_PROVIDERS.qwen.logo,
  [CredentialType.META]: AI_PROVIDERS.meta.logo,
};

export const CredentialItem = ({data}: {data: Credential}) =>{
    const removeCredential = useRemoveCredential();

    const handleRemove = () => {
        removeCredential.mutate({id: data.id});
    }

    const logo = credentialLogos[data.type] || "/logos/openai.svg";

    return (
        <EntityItem
            href={`/credentials/${data.id}`}
            title={data.name}
            subtitle={
                <>
                    Updated {formatDistanceToNow(data.updatedAt,{addSuffix: true})}{" "}
                    &bull; Created{" "}
                    {formatDistanceToNow(data.createdAt,{addSuffix: true})}
                </>
            }
            image={
                <div className="size-8 flex items-center justify-center">
                    <Image src={logo} alt={data.type} width={20} height={20} />
                </div>
            }
            onRemove={handleRemove}
            isRemoving={removeCredential.isPending}
        />
    )
}